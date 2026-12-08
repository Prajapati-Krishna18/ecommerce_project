"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import { serializeUserAddresses, type SavedAddressDTO } from "@/lib/orders-service";
import {
  addressSchema,
  profileSchema,
  zodFieldErrors,
  type AddressFormInput,
  type ProfileFormInput,
} from "@/lib/validation";
import User, { type IAddress } from "@/models/User";

export type ActionResult<T = unknown> = {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
};

export async function updateProfileAction(
  input: ProfileFormInput
): Promise<
  ActionResult<{
    id: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    provider: string;
    createdAt: string;
  }>
> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error:
        Object.values(fieldErrors)[0] ?? "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  await connectDB();

  const updated = await User.findByIdAndUpdate(
    user.id,
    parsed.data.phone
      ? { $set: { name: parsed.data.name, phone: parsed.data.phone } }
      : { $set: { name: parsed.data.name }, $unset: { phone: 1 } },
    { new: true, runValidators: true }
  )
    .select("name email phone role provider createdAt")
    .lean();

  if (!updated) {
    return { ok: false, error: "User account not found." };
  }

  revalidatePath("/account");
  revalidatePath("/account/profile");

  return {
    ok: true,
    data: {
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
  };
}

export async function addAddressAction(
  input: AddressFormInput
): Promise<ActionResult<SavedAddressDTO[]>> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error: Object.values(fieldErrors)[0] ?? "Please fix the address fields.",
      fieldErrors,
    };
  }

  await connectDB();
  const userDoc = await User.findById(user.id);
  if (!userDoc) {
    return { ok: false, error: "User account not found." };
  }

  const makeDefault =
    Boolean(parsed.data.isDefault) || userDoc.addresses.length === 0;
  if (makeDefault) {
    for (const existing of userDoc.addresses) {
      existing.isDefault = false;
    }
  }

  userDoc.addresses.push({
    label: parsed.data.label || "Home",
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    street: parsed.data.street,
    city: parsed.data.city,
    state: parsed.data.state,
    postalCode: parsed.data.postalCode,
    country: parsed.data.country || "India",
    isDefault: makeDefault,
  } as IAddress);

  await userDoc.save();
  revalidatePath("/account");
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");

  return {
    ok: true,
    data: serializeUserAddresses(userDoc.addresses),
  };
}

export async function setDefaultAddressAction(
  addressId: string
): Promise<ActionResult<SavedAddressDTO[]>> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  if (!mongoose.isValidObjectId(addressId)) {
    return { ok: false, error: "Valid Address ID is required." };
  }

  await connectDB();
  const userDoc = await User.findById(user.id);
  if (!userDoc) {
    return { ok: false, error: "User account not found." };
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
    return { ok: false, error: "Address not found." };
  }

  await userDoc.save();
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");

  return {
    ok: true,
    data: serializeUserAddresses(userDoc.addresses),
  };
}

export async function deleteAddressAction(
  addressId: string
): Promise<ActionResult<SavedAddressDTO[]>> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  if (!mongoose.isValidObjectId(addressId)) {
    return { ok: false, error: "Valid Address ID is required." };
  }

  await connectDB();
  const userDoc = await User.findById(user.id);
  if (!userDoc) {
    return { ok: false, error: "User account not found." };
  }

  const before = userDoc.addresses.length;
  userDoc.addresses = userDoc.addresses.filter(
    (addr) =>
      (addr as IAddress & { _id?: { toString(): string } })._id?.toString() !==
      addressId
  );

  if (userDoc.addresses.length === before) {
    return { ok: false, error: "Address not found." };
  }

  if (
    userDoc.addresses.length > 0 &&
    !userDoc.addresses.some((addr) => addr.isDefault)
  ) {
    userDoc.addresses[0].isDefault = true;
  }

  await userDoc.save();
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");

  return {
    ok: true,
    data: serializeUserAddresses(userDoc.addresses),
  };
}
