"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import EmptyState from "@/components/store/empty-state";
import SafeProductImage from "@/components/store/safe-product-image";
import { WishlistSkeleton } from "@/components/store/store-skeletons";
import type { ProductDTO } from "@/lib/products-service";
import { useCartStore } from "@/lib/stores/cart.store";
import { useWishlistStore } from "@/lib/stores/wishlist.store";

export default function WishlistPage() {
  const productIds = useWishlistStore((state) => state.productIds);
  const products = useWishlistStore((state) => state.products);
  const hasHydrated = useWishlistStore((state) => state.hasHydrated);
  const isSyncing = useWishlistStore((state) => state.isSyncing);
  const errorMessage = useWishlistStore((state) => state.errorMessage);
  const removeItem = useWishlistStore((state) => state.removeItem);
  const clearWishlist = useWishlistStore((state) => state.clearWishlist);
  const fetchWishlistProducts = useWishlistStore(
    (state) => state.fetchWishlistProducts
  );
  const clearError = useWishlistStore((state) => state.clearError);

  const addToCart = useCartStore((state) => state.addItem);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fetchedSignatureRef = useRef<string>("");

  const signature = productIds.join(",");

  useEffect(() => {
    if (!hasHydrated) return;
    if (productIds.length === 0) {
      fetchedSignatureRef.current = "";
      return;
    }

    const loadedIds = new Set(products.map((item) => item.id));
    const missingAny = productIds.some((id) => !loadedIds.has(id));
    if (!missingAny) return;
    if (fetchedSignatureRef.current === signature) return;

    fetchedSignatureRef.current = signature;
    void fetchWishlistProducts();
  }, [hasHydrated, productIds, products, signature, fetchWishlistProducts]);

  if (!hasHydrated) {
    return <WishlistSkeleton />;
  }

  const productMap = new Map(products.map((product) => [product.id, product]));
  const orderedProducts = productIds
    .map((id) => productMap.get(id))
    .filter((item): item is ProductDTO => Boolean(item));

  const handleMoveToCart = (product: ProductDTO) => {
    if (product.stock < 1) {
      setFeedback({
        type: "error",
        text: `${product.name} is currently out of stock.`,
      });
      return;
    }

    const result = addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images[0] ?? "",
      variant:
        [product.colors[0], product.sizes[0]].filter(Boolean).join(" / ") ||
        "Standard",
      quantity: 1,
      stock: product.stock,
    });

    if (!result.ok) {
      setFeedback({
        type: "error",
        text: result.error ?? `Unable to move ${product.name} to cart.`,
      });
      return;
    }

    removeItem(product.id);
    setFeedback({
      type: "success",
      text: `${product.name} moved to your cart.`,
    });
  };

  const handleAddToCartKeep = (product: ProductDTO) => {
    if (product.stock < 1) {
      setFeedback({
        type: "error",
        text: `${product.name} is currently out of stock.`,
      });
      return;
    }

    const result = addToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images[0] ?? "",
      variant:
        [product.colors[0], product.sizes[0]].filter(Boolean).join(" / ") ||
        "Standard",
      quantity: 1,
      stock: product.stock,
    });

    if (!result.ok) {
      setFeedback({
        type: "error",
        text: result.error ?? `Unable to add ${product.name} to cart.`,
      });
      return;
    }

    setFeedback({
      type: "success",
      text: `${product.name} added to your cart.`,
    });
  };

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {/* Breadcrumb & Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-medium text-[#71717A]"
            >
              <Link href="/" className="transition hover:text-[#18181B]">
                Home
              </Link>
              <span>/</span>
              <Link href="/account" className="transition hover:text-[#18181B]">
                Account
              </Link>
              <span>/</span>
              <span className="text-[#18181B]">Wishlist</span>
            </nav>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              Saved Wishlist
            </h1>
            <p className="mt-1.5 text-sm text-[#71717A]">
              {productIds.length === 0
                ? "Keep track of products you want to revisit or buy later."
                : `${productIds.length} ${productIds.length === 1 ? "saved product" : "saved products"}.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isSyncing && (
              <span className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-3 py-1.5 text-xs font-medium text-[#71717A]">
                Syncing wishlist...
              </span>
            )}
            {productIds.length > 0 && (
              <button
                type="button"
                onClick={clearWishlist}
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#71717A] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                Clear Wishlist
              </button>
            )}
            <Link
              href="/cart"
              className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
            >
              View Cart →
            </Link>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
          >
            <span className="font-medium">{errorMessage}</span>
            <button
              type="button"
              onClick={clearError}
              className="text-xs font-semibold text-amber-800 underline underline-offset-4 hover:text-[#18181B]"
            >
              Dismiss
            </button>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-[#FBBF24] bg-amber-50 text-[#18181B]"
            }`}
          >
            <span className="font-medium">{feedback.text}</span>
            <div className="flex items-center gap-4">
              {feedback.type === "success" && (
                <Link
                  href="/cart"
                  className="text-xs font-semibold text-amber-800 underline underline-offset-4 hover:text-[#18181B]"
                >
                  Go to Cart →
                </Link>
              )}
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs font-semibold underline underline-offset-4"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {productIds.length === 0 ? (
          <EmptyState
            icon="wishlist"
            title="Your wishlist is empty"
            description="Save your favourite headphones, wearables, footwear, and lifestyle pieces while browsing NOVA Store."
            actionLabel="Browse Products"
            actionHref="/products"
            secondaryLabel="Explore Categories"
            secondaryHref="/categories"
          />
        ) : isSyncing && orderedProducts.length === 0 ? (
          <WishlistSkeleton />
        ) : orderedProducts.length === 0 ? (
          <EmptyState
            icon="wishlist"
            title="Saved items are unavailable"
            description="Previously saved items could not be found in the current catalog."
            actionLabel="Clear Wishlist"
            onAction={clearWishlist}
            secondaryLabel="Browse Products"
            secondaryHref="/products"
          />
        ) : (
          <section
            aria-label="Wishlist items"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {orderedProducts.map((product) => {
              const discount =
                product.originalPrice > product.price
                  ? Math.round(
                      ((product.originalPrice - product.price) /
                        product.originalPrice) *
                        100
                    )
                  : 0;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
                >
                  <div className="relative h-60 w-full overflow-hidden bg-[#F8F8F8]">
                    <Link
                      href={`/products/${product.id}`}
                      className="block h-full w-full"
                    >
                      <SafeProductImage
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                      />
                    </Link>

                    {discount > 0 && (
                      <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-[#FBBF24] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black">
                        -{discount}%
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => removeItem(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E4E7] bg-white/95 text-sm font-semibold text-[#71717A] shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      ×
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-600">
                      {product.category} • {product.brand}
                    </p>

                    <Link href={`/products/${product.id}`}>
                      <h2 className="mt-2 line-clamp-2 min-h-12 text-base font-medium leading-6 text-[#18181B] transition hover:text-amber-600">
                        {product.name}
                      </h2>
                    </Link>

                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-amber-600">
                        ★ {product.rating.toFixed(1)}{" "}
                        <span className="text-[#71717A]">
                          ({product.numReviews})
                        </span>
                      </span>
                      <span
                        className={
                          product.stock > 0
                            ? "font-medium text-emerald-700"
                            : "font-medium text-red-600"
                        }
                      >
                        {product.stock > 0 ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2.5">
                      <span className="text-xl font-semibold text-[#18181B]">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                      {product.originalPrice > product.price && (
                        <span className="text-sm text-[#71717A] line-through">
                          ₹{product.originalPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <div className="mt-auto grid gap-2 pt-5">
                      <button
                        type="button"
                        disabled={product.stock === 0}
                        onClick={() => handleMoveToCart(product)}
                        className="w-full rounded-lg bg-[#FBBF24] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:border disabled:border-[#E4E4E7] disabled:bg-[#F8F8F8] disabled:text-[#71717A]"
                      >
                        {product.stock > 0 ? "Move to Cart →" : "Out of Stock"}
                      </button>

                      <button
                        type="button"
                        disabled={product.stock === 0}
                        onClick={() => handleAddToCartKeep(product)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Add to Cart (Keep Saved)
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
