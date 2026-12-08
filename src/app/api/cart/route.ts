import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import {
  formatVariantObject,
  loadServerCart,
  mergeGuestCartWithUserCart,
  parseVariantString,
  type IncomingCartItemInput,
} from "@/lib/cart-wishlist-service";
import { connectDB } from "@/lib/mongodb";
import Cart from "@/models/Cart";
import Product from "@/models/Product";

export async function GET() {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const cart = await loadServerCart(authResult.user.id);
    return NextResponse.json(cart, { status: 200 });
  } catch (error) {
    console.error("GET /api/cart error:", error);
    return NextResponse.json(
      { error: "Failed to load cart." },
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

    // Batch merge mode (used when guest logs in)
    if (body.mode === "merge") {
      const rawItems = Array.isArray(body.items) ? body.items : [];
      const incoming: IncomingCartItemInput[] = rawItems
        .filter((entry): entry is Record<string, unknown> =>
          Boolean(entry && typeof entry === "object")
        )
        .map((entry) => {
          const parsedQty = Math.floor(Number(entry.quantity));
          return {
            productId:
              typeof entry.productId === "string" ? entry.productId.trim() : "",
            quantity: Number.isFinite(parsedQty) ? parsedQty : 0,
            variant:
              typeof entry.variant === "string" ? entry.variant.trim() : "Standard",
          };
        })
        .filter((entry) => entry.quantity >= 1);

      const merged = await mergeGuestCartWithUserCart(
        authResult.user.id,
        incoming
      );
      return NextResponse.json(merged, { status: 200 });
    }

    // Single-item add
    const productId =
      typeof body.productId === "string" ? body.productId.trim() : "";
    const quantity = Number(body.quantity ?? 1);
    const variant =
      typeof body.variant === "string" && body.variant.trim()
        ? body.variant.trim()
        : "Standard";

    if (!mongoose.isValidObjectId(productId)) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json(
        { error: "Quantity must be a positive integer." },
        { status: 400 }
      );
    }

    await connectDB();

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    })
      .select("name stock")
      .lean();

    if (!product) {
      return NextResponse.json(
        { error: "Product not found or unavailable." },
        { status: 404 }
      );
    }

    if (product.stock < 1) {
      return NextResponse.json(
        { error: `${product.name} is currently out of stock.` },
        { status: 400 }
      );
    }

    const existingCart = await Cart.findOne({ user: authResult.user.id });
    const parsedVariant = parseVariantString(variant);

    if (!existingCart) {
      if (quantity > product.stock) {
        return NextResponse.json(
          {
            error: `Only ${product.stock} unit(s) of ${product.name} are available.`,
          },
          { status: 400 }
        );
      }

      await Cart.create({
        user: new mongoose.Types.ObjectId(authResult.user.id),
        products: [
          {
            product: new mongoose.Types.ObjectId(productId),
            quantity,
            selectedVariant: parsedVariant,
          },
        ],
      });
    } else {
      const targetIndex = existingCart.products.findIndex(
        (entry) =>
          entry.product.toString() === productId &&
          formatVariantObject(entry.selectedVariant) === variant
      );
      const totalExistingForProduct = existingCart.products.reduce(
        (sum, entry) =>
          entry.product.toString() === productId ? sum + entry.quantity : sum,
        0
      );

      if (totalExistingForProduct + quantity > product.stock) {
        return NextResponse.json(
          {
            error: `Only ${product.stock} unit(s) of ${product.name} are available.`,
          },
          { status: 400 }
        );
      }

      if (targetIndex > -1) {
        existingCart.products[targetIndex].quantity += quantity;
      } else {
        if (existingCart.products.length >= 50) {
          return NextResponse.json(
            { error: "Maximum of 50 distinct items allowed in cart." },
            { status: 400 }
          );
        }
        existingCart.products.push({
          product: new mongoose.Types.ObjectId(productId),
          quantity,
          selectedVariant: parsedVariant,
        });
      }

      await existingCart.save();
    }

    const updatedCart = await loadServerCart(authResult.user.id);
    return NextResponse.json(updatedCart, { status: 200 });
  } catch (error) {
    console.error("POST /api/cart error:", error);
    return NextResponse.json(
      { error: "Failed to update cart." },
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

    const productId =
      typeof body.productId === "string" ? body.productId.trim() : "";
    const variant =
      typeof body.variant === "string" && body.variant.trim()
        ? body.variant.trim()
        : "Standard";
    const quantity = Number(body.quantity);

    if (!mongoose.isValidObjectId(productId)) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json(
        { error: "Quantity must be an integer of at least 1." },
        { status: 400 }
      );
    }

    await connectDB();

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    })
      .select("name stock")
      .lean();

    if (!product) {
      return NextResponse.json(
        { error: "Product not found or unavailable." },
        { status: 404 }
      );
    }

    if (quantity > product.stock) {
      return NextResponse.json(
        {
          error: `Only ${product.stock} unit(s) of ${product.name} are in stock.`,
        },
        { status: 400 }
      );
    }

    const cartDoc = await Cart.findOne({ user: authResult.user.id });
    if (!cartDoc) {
      return NextResponse.json(
        { error: "Cart item not found." },
        { status: 404 }
      );
    }

    const otherVariantsQty = cartDoc.products.reduce((sum, entry) => {
      if (
        entry.product.toString() === productId &&
        formatVariantObject(entry.selectedVariant) !== variant
      ) {
        return sum + entry.quantity;
      }
      return sum;
    }, 0);

    if (otherVariantsQty + quantity > product.stock) {
      return NextResponse.json(
        {
          error: `Only ${product.stock} unit(s) of ${product.name} are in stock across all variants.`,
        },
        { status: 400 }
      );
    }

    const item = cartDoc.products.find(
      (entry) =>
        entry.product.toString() === productId &&
        formatVariantObject(entry.selectedVariant) === variant
    );

    if (!item) {
      return NextResponse.json(
        { error: "Cart item not found." },
        { status: 404 }
      );
    }

    item.quantity = quantity;
    await cartDoc.save();

    const updatedCart = await loadServerCart(authResult.user.id);
    return NextResponse.json(updatedCart, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/cart error:", error);
    return NextResponse.json(
      { error: "Failed to update cart quantity." },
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
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    const clear =
      searchParams.get("clear") === "true" || Boolean(body?.clear === true);

    await connectDB();

    if (clear) {
      await Cart.findOneAndUpdate(
        { user: authResult.user.id },
        { $set: { products: [] } }
      );
      const cleared = await loadServerCart(authResult.user.id);
      return NextResponse.json(cleared, { status: 200 });
    }

    const productId =
      searchParams.get("productId")?.trim() ??
      (typeof body?.productId === "string" ? body.productId.trim() : "");
    const variant =
      searchParams.get("variant")?.trim() ??
      (typeof body?.variant === "string" && body.variant.trim()
        ? body.variant.trim()
        : "Standard");

    if (!mongoose.isValidObjectId(productId)) {
      return NextResponse.json(
        { error: "Provide clear=true or a valid productId to remove." },
        { status: 400 }
      );
    }

    const cartDoc = await Cart.findOne({ user: authResult.user.id });
    if (cartDoc) {
      cartDoc.products = cartDoc.products.filter(
        (entry) =>
          !(
            entry.product.toString() === productId &&
            formatVariantObject(entry.selectedVariant) === variant
          )
      );
      await cartDoc.save();
    }

    const updatedCart = await loadServerCart(authResult.user.id);
    return NextResponse.json(updatedCart, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/cart error:", error);
    return NextResponse.json(
      { error: "Failed to remove item from cart." },
      { status: 500 }
    );
  }
}
