"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth-helpers";
import {
  formatVariantObject,
  loadServerCart,
  loadServerWishlist,
  MAX_DISTINCT_CART_ITEMS,
  parseVariantString,
  type ServerCartResponse,
  type ServerWishlistResponse,
} from "@/lib/cart-wishlist-service";
import { connectDB } from "@/lib/mongodb";
import Cart from "@/models/Cart";
import Product from "@/models/Product";
import User from "@/models/User";

export async function addCartItemAction(input: {
  productId: string;
  quantity?: number;
  variant?: string;
}): Promise<{ ok: boolean; cart?: ServerCartResponse; error?: string }> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const productId = input.productId?.trim() ?? "";
  const quantity = Math.floor(Number(input.quantity ?? 1));
  const variant = input.variant?.trim() || "Standard";

  if (!mongoose.isValidObjectId(productId)) {
    return { ok: false, error: "Invalid product ID." };
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, error: "Quantity must be a positive integer." };
  }

  await connectDB();

  const product = await Product.findOne({ _id: productId, isActive: true })
    .select("name stock")
    .lean();
  if (!product || product.stock < 1) {
    return { ok: false, error: "Product is unavailable or out of stock." };
  }

  const existingCart = await Cart.findOne({ user: user.id });
  const parsedVariant = parseVariantString(variant);

  if (!existingCart) {
    if (quantity > product.stock) {
      return {
        ok: false,
        error: `Only ${product.stock} unit(s) of ${product.name} available.`,
      };
    }
    await Cart.create({
      user: new mongoose.Types.ObjectId(user.id),
      products: [
        {
          product: new mongoose.Types.ObjectId(productId),
          quantity,
          selectedVariant: parsedVariant,
        },
      ],
    });
  } else {
    const totalExisting = existingCart.products.reduce(
      (sum, e) => (e.product.toString() === productId ? sum + e.quantity : sum),
      0
    );
    if (totalExisting + quantity > product.stock) {
      return {
        ok: false,
        error: `Only ${product.stock} unit(s) of ${product.name} available.`,
      };
    }

    const idx = existingCart.products.findIndex(
      (e) =>
        e.product.toString() === productId &&
        formatVariantObject(e.selectedVariant) === variant
    );

    if (idx > -1) {
      existingCart.products[idx].quantity += quantity;
    } else {
      if (existingCart.products.length >= MAX_DISTINCT_CART_ITEMS) {
        return {
          ok: false,
          error: `Maximum of ${MAX_DISTINCT_CART_ITEMS} distinct items allowed.`,
        };
      }
      existingCart.products.push({
        product: new mongoose.Types.ObjectId(productId),
        quantity,
        selectedVariant: parsedVariant,
      });
    }

    await existingCart.save();
  }

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { ok: true, cart: await loadServerCart(user.id) };
}

export async function clearCartAction(): Promise<{
  ok: boolean;
  cart?: ServerCartResponse;
  error?: string;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  await connectDB();
  await Cart.findOneAndUpdate(
    { user: user.id },
    { $set: { products: [] } }
  );

  revalidatePath("/cart");
  revalidatePath("/checkout");
  return { ok: true, cart: await loadServerCart(user.id) };
}

export async function toggleWishlistAction(
  productId: string
): Promise<{
  ok: boolean;
  added?: boolean;
  wishlist?: ServerWishlistResponse;
  error?: string;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  if (!mongoose.isValidObjectId(productId)) {
    return { ok: false, error: "Invalid product ID." };
  }

  await connectDB();
  const productExists = await Product.exists({
    _id: productId,
    isActive: true,
  });
  if (!productExists) {
    return { ok: false, error: "Product not found." };
  }

  const userDoc = await User.findById(user.id).select("wishlist");
  if (!userDoc) {
    return { ok: false, error: "User not found." };
  }

  const hasItem = userDoc.wishlist.some((id) => id.toString() === productId);
  if (hasItem) {
    userDoc.wishlist = userDoc.wishlist.filter(
      (id) => id.toString() !== productId
    );
  } else {
    userDoc.wishlist.push(new mongoose.Types.ObjectId(productId));
  }

  await userDoc.save();
  revalidatePath("/wishlist");
  revalidatePath("/account");

  return {
    ok: true,
    added: !hasItem,
    wishlist: await loadServerWishlist(user.id),
  };
}
