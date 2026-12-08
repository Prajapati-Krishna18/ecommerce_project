import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { calculateCartTotals, type CartTotals } from "@/lib/pricing";
import { serializeProduct, type ProductDTO } from "@/lib/products-service";
import type { CartItem } from "@/lib/stores/cart.store";
import Cart, { type ICartVariant } from "@/models/Cart";
import Product, { type IProduct } from "@/models/Product";
import User from "@/models/User";

export type ServerCartResponse = CartTotals & {
  items: CartItem[];
  warnings: string[];
};

export type ServerWishlistResponse = {
  productIds: string[];
  products: ProductDTO[];
};

export function parseVariantString(variant?: string): ICartVariant | undefined {
  const trimmed = variant?.trim() ?? "";
  if (!trimmed || trimmed === "Standard") {
    return undefined;
  }

  const parts = trimmed
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) return undefined;
  if (parts.length === 1) {
    return { color: parts[0] };
  }
  return {
    color: parts[0],
    size: parts.slice(1).join(" / "),
  };
}

export function formatVariantObject(variant?: ICartVariant): string {
  if (!variant) return "Standard";
  const parts = [variant.color, variant.size]
    .map((part) => part?.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join(" / ") : "Standard";
}

function buildCartKey(productId: string, variant: string): string {
  return `${productId}::${variant.trim() || "Standard"}`;
}

export const MAX_DISTINCT_CART_ITEMS = 50;

export async function loadServerCart(
  userId: string
): Promise<ServerCartResponse> {
  await connectDB();

  const cartDoc = await Cart.findOne({ user: userId }).lean();
  if (!cartDoc || cartDoc.products.length === 0) {
    return {
      items: [],
      warnings: [],
      ...calculateCartTotals([]),
    };
  }

  const productIds = Array.from(
    new Set(cartDoc.products.map((entry) => entry.product.toString()))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const dbProducts = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  }).lean();

  const productMap = new Map<
    string,
    IProduct & { _id: mongoose.Types.ObjectId }
  >();
  for (const prod of dbProducts) {
    productMap.set(prod._id.toString(), prod);
  }

  const mergedMap = new Map<string, CartItem>();
  const allocatedByProduct = new Map<string, number>();
  const warnings: string[] = [];
  let needsDbCleanup = false;

  for (const entry of cartDoc.products) {
    const pid = entry.product.toString();
    const dbProduct = productMap.get(pid);

    if (!dbProduct || dbProduct.stock < 1) {
      needsDbCleanup = true;
      if (dbProduct) {
        warnings.push(`${dbProduct.name} is out of stock and was removed.`);
      }
      continue;
    }

    const remainingForProduct = Math.max(
      0,
      dbProduct.stock - (allocatedByProduct.get(pid) ?? 0)
    );
    if (remainingForProduct < 1) {
      needsDbCleanup = true;
      warnings.push(
        `Adjusted ${dbProduct.name} quantity to available stock (${dbProduct.stock}).`
      );
      continue;
    }

    const variantLabel = formatVariantObject(entry.selectedVariant);
    const key = buildCartKey(pid, variantLabel);
    const existing = mergedMap.get(key);
    const desiredAddition = Math.max(1, Math.floor(entry.quantity));
    const cappedAddition = Math.min(desiredAddition, remainingForProduct);

    if (desiredAddition > remainingForProduct) {
      needsDbCleanup = true;
      warnings.push(
        `Adjusted ${dbProduct.name} quantity to available stock (${dbProduct.stock}).`
      );
    }

    allocatedByProduct.set(
      pid,
      (allocatedByProduct.get(pid) ?? 0) + cappedAddition
    );

    mergedMap.set(key, {
      productId: pid,
      name: dbProduct.name,
      price: dbProduct.price,
      image: dbProduct.images[0] ?? "",
      variant: variantLabel,
      quantity: (existing?.quantity ?? 0) + cappedAddition,
      stock: dbProduct.stock,
    });
  }

  const items = Array.from(mergedMap.values());

  if (needsDbCleanup) {
    await Cart.findOneAndUpdate(
      { user: userId },
      {
        $set: {
          products: items.map((item) => ({
            product: new mongoose.Types.ObjectId(item.productId),
            quantity: item.quantity,
            selectedVariant: parseVariantString(item.variant),
          })),
        },
      }
    );
  }

  return {
    items,
    warnings,
    ...calculateCartTotals(items),
  };
}

export type IncomingCartItemInput = {
  productId: string;
  quantity: number;
  variant?: string;
};

export async function mergeGuestCartWithUserCart(
  userId: string,
  incomingItems: IncomingCartItemInput[]
): Promise<ServerCartResponse> {
  await connectDB();

  const existingServer = await loadServerCart(userId);
  const mergedMap = new Map<string, { productId: string; variant: string; quantity: number }>();
  const allocatedByProduct = new Map<string, number>();

  for (const item of existingServer.items) {
    const key = buildCartKey(item.productId, item.variant);
    mergedMap.set(key, {
      productId: item.productId,
      variant: item.variant,
      quantity: item.quantity,
    });
    allocatedByProduct.set(
      item.productId,
      (allocatedByProduct.get(item.productId) ?? 0) + item.quantity
    );
  }

  const validIncomingIds = Array.from(
    new Set(
      incomingItems
        .map((item) => item.productId)
        .filter((id) => mongoose.isValidObjectId(id))
    )
  ).map((id) => new mongoose.Types.ObjectId(id));

  const incomingProducts =
    validIncomingIds.length > 0
      ? await Product.find({
          _id: { $in: validIncomingIds },
          isActive: true,
        })
          .select("_id stock")
          .lean()
      : [];

  const stockMap = new Map<string, number>();
  for (const prod of incomingProducts) {
    stockMap.set(prod._id.toString(), prod.stock);
  }

  for (const incoming of incomingItems) {
    if (!mongoose.isValidObjectId(incoming.productId)) continue;
    const stock = stockMap.get(incoming.productId);
    if (!stock || stock < 1) continue;

    const qty = Number.isInteger(incoming.quantity) ? incoming.quantity : 1;
    if (qty < 1) continue;

    const remainingStock = Math.max(
      0,
      stock - (allocatedByProduct.get(incoming.productId) ?? 0)
    );
    if (remainingStock < 1) continue;

    const variant = incoming.variant?.trim() || "Standard";
    const key = buildCartKey(incoming.productId, variant);
    const existing = mergedMap.get(key);

    if (!existing && mergedMap.size >= MAX_DISTINCT_CART_ITEMS) {
      continue;
    }

    const addQty = Math.min(qty, remainingStock);
    allocatedByProduct.set(
      incoming.productId,
      (allocatedByProduct.get(incoming.productId) ?? 0) + addQty
    );

    mergedMap.set(key, {
      productId: incoming.productId,
      variant,
      quantity: (existing?.quantity ?? 0) + addQty,
    });
  }

  const nextProducts = Array.from(mergedMap.values()).map((entry) => ({
    product: new mongoose.Types.ObjectId(entry.productId),
    quantity: entry.quantity,
    selectedVariant: parseVariantString(entry.variant),
  }));

  await Cart.findOneAndUpdate(
    { user: userId },
    { $set: { user: new mongoose.Types.ObjectId(userId), products: nextProducts } },
    { upsert: true, returnDocument: "after" }
  );

  return loadServerCart(userId);
}

export async function loadServerWishlist(
  userId: string
): Promise<ServerWishlistResponse> {
  await connectDB();

  const user = await User.findById(userId).select("wishlist").lean();
  const rawIds = (user?.wishlist ?? []).map((id) => id.toString());

  if (rawIds.length === 0) {
    return { productIds: [], products: [] };
  }

  const objectIds = rawIds
    .filter((id) => mongoose.isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));

  const dbProducts = await Product.find({
    _id: { $in: objectIds },
    isActive: true,
  }).lean();

  const productMap = new Map<string, ProductDTO>();
  for (const doc of dbProducts) {
    productMap.set(
      doc._id.toString(),
      serializeProduct(doc as IProduct & { _id: mongoose.Types.ObjectId })
    );
  }

  const orderedIds: string[] = [];
  const orderedProducts: ProductDTO[] = [];

  for (const id of rawIds) {
    const product = productMap.get(id);
    if (product && !orderedIds.includes(id)) {
      orderedIds.push(id);
      orderedProducts.push(product);
    }
  }

  return {
    productIds: orderedIds,
    products: orderedProducts,
  };
}
