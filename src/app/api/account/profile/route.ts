import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function GET() {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    await connectDB();

    const dbUser = await User.findById(authResult.user.id)
      .select("name email phone role provider isActive createdAt")
      .lean();

    if (!dbUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        profile: {
          id: dbUser._id.toString(),
          name: dbUser.name,
          email: dbUser.email,
          phone: dbUser.phone ?? "",
          role: dbUser.role,
          provider: dbUser.provider,
          createdAt: dbUser.createdAt
            ? new Date(dbUser.createdAt).toISOString()
            : "",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/account/profile error:", error);
    return NextResponse.json(
      { error: "Unable to load profile." },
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

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const fieldErrors: Record<string, string> = {};

    if (!name || name.length < 2 || name.length > 80) {
      fieldErrors.name = "Full name must be between 2 and 80 characters.";
    }

    if (phone) {
      const digits = phone.replace(/\D/g, "");
      if (
        !/^\+?[0-9\s\-()]{7,20}$/.test(phone) ||
        digits.length < 7 ||
        digits.length > 15
      ) {
        fieldErrors.phone = "Please enter a valid phone number (7–15 digits).";
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        {
          error:
            Object.values(fieldErrors)[0] ??
            "Please fix the highlighted fields.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectDB();

    const updated = await User.findByIdAndUpdate(
      authResult.user.id,
      {
        $set: {
          name,
          phone: phone || undefined,
        },
      },
      { new: true, runValidators: true }
    )
      .select("name email phone role provider createdAt")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json(
      {
        profile: {
          id: updated._id.toString(),
          name: updated.name,
          email: updated.email,
          phone: updated.phone ?? "",
          role: updated.role,
          provider: updated.provider,
          createdAt: updated.createdAt
            ? new Date(updated.createdAt).toISOString()
            : "",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/account/profile error:", error);
    return NextResponse.json(
      { error: "Unable to update profile right now." },
      { status: 500 }
    );
  }
}
