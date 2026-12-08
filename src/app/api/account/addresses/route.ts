import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import {
  serializeUserAddresses,
  validateShippingFields,
} from "@/lib/orders-service";
import User, { type IAddress } from "@/models/User";

export async function GET() {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    await connectDB();

    const userDoc = await User.findById(authResult.user.id)
      .select("name email phone addresses")
      .lean();

    if (!userDoc) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        user: {
          id: userDoc._id.toString(),
          name: userDoc.name,
          email: userDoc.email,
          phone: userDoc.phone ?? "",
        },
        addresses: serializeUserAddresses(userDoc.addresses ?? []),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/account/addresses error:", error);
    return NextResponse.json(
      { error: "Unable to load saved addresses." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const validation = validateShippingFields({
      fullName: typeof body.fullName === "string" ? body.fullName : "",
      phone: typeof body.phone === "string" ? body.phone : "",
      street: typeof body.street === "string" ? body.street : "",
      city: typeof body.city === "string" ? body.city : "",
      state: typeof body.state === "string" ? body.state : "",
      postalCode: typeof body.postalCode === "string" ? body.postalCode : "",
      country: typeof body.country === "string" ? body.country : "India",
    });

    if (!validation.valid) {
      const firstMessage =
        Object.values(validation.fieldErrors)[0] ??
        "Please fix the address fields.";
      return NextResponse.json(
        { error: firstMessage, fieldErrors: validation.fieldErrors },
        { status: 400 }
      );
    }

    await connectDB();

    const userDoc = await User.findById(authResult.user.id);
    if (!userDoc) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const makeDefault =
      Boolean(body.isDefault) || userDoc.addresses.length === 0;
    if (makeDefault) {
      for (const existing of userDoc.addresses) {
        existing.isDefault = false;
      }
    }

    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim().slice(0, 40)
        : "Home";

    userDoc.addresses.push({
      label,
      fullName: validation.sanitized.fullName,
      phone: validation.sanitized.phone,
      street: validation.sanitized.street,
      city: validation.sanitized.city,
      state: validation.sanitized.state,
      postalCode: validation.sanitized.postalCode,
      country: validation.sanitized.country,
      isDefault: makeDefault,
    } as IAddress);

    await userDoc.save();

    return NextResponse.json(
      {
        addresses: serializeUserAddresses(userDoc.addresses),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/account/addresses error:", error);
    return NextResponse.json(
      { error: "Unable to save address." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const body = (await request.json().catch(() => null)) as {
      addressId?: unknown;
    } | null;

    const addressId =
      typeof body?.addressId === "string" ? body.addressId.trim() : "";

    if (!addressId || !mongoose.isValidObjectId(addressId)) {
      return NextResponse.json(
        { error: "Valid Address ID is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const userDoc = await User.findById(authResult.user.id);
    if (!userDoc) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    let found = false;
    for (const addr of userDoc.addresses) {
      const subId = (addr as IAddress & { _id?: { toString(): string } })._id?.toString();
      if (subId === addressId) {
        addr.isDefault = true;
        found = true;
      } else {
        addr.isDefault = false;
      }
    }

    if (!found) {
      return NextResponse.json({ error: "Address not found." }, { status: 404 });
    }

    await userDoc.save();

    return NextResponse.json(
      { addresses: serializeUserAddresses(userDoc.addresses) },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/account/addresses error:", error);
    return NextResponse.json(
      { error: "Unable to update default address." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    const addressId = searchParams.get("id")?.trim() ?? "";

    if (!addressId || !mongoose.isValidObjectId(addressId)) {
      return NextResponse.json(
        { error: "Valid Address ID is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const userDoc = await User.findById(authResult.user.id);
    if (!userDoc) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const beforeCount = userDoc.addresses.length;
    userDoc.addresses = userDoc.addresses.filter(
      (addr) =>
        (addr as IAddress & { _id?: { toString(): string } })._id?.toString() !==
        addressId
    );

    if (userDoc.addresses.length === beforeCount) {
      return NextResponse.json({ error: "Address not found." }, { status: 404 });
    }

    if (
      userDoc.addresses.length > 0 &&
      !userDoc.addresses.some((addr) => addr.isDefault)
    ) {
      userDoc.addresses[0].isDefault = true;
    }

    await userDoc.save();

    return NextResponse.json(
      { addresses: serializeUserAddresses(userDoc.addresses) },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE /api/account/addresses error:", error);
    return NextResponse.json(
      { error: "Unable to delete address." },
      { status: 500 }
    );
  }
}
