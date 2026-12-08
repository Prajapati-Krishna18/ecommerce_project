"use client";

import Link from "next/link";
import EmptyState from "@/components/store/empty-state";
import SafeProductImage from "@/components/store/safe-product-image";
import { CartSkeleton } from "@/components/store/store-skeletons";
import {
  calculateCartTotals,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/pricing";
import { useCartStore } from "@/lib/stores/cart.store";

export default function CartPage() {
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const isSyncing = useCartStore((state) => state.isSyncing);
  const errorMessage = useCartStore((state) => state.errorMessage);
  const increaseQuantity = useCartStore((state) => state.increaseQuantity);
  const decreaseQuantity = useCartStore((state) => state.decreaseQuantity);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const clearError = useCartStore((state) => state.clearError);

  if (!hasHydrated) {
    return <CartSkeleton />;
  }

  const { subtotal, shipping, total, totalQuantity, amountToFreeShipping } =
    calculateCartTotals(items);

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-6">
          <div>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-medium text-[#71717A]"
            >
              <Link href="/" className="transition hover:text-[#18181B]">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#18181B]">Shopping Cart</span>
            </nav>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              Your Shopping Cart
            </h1>
            <p className="mt-1.5 text-sm text-[#71717A]">
              {totalQuantity === 0
                ? "Review your selected products before proceeding to checkout."
                : `${totalQuantity} ${totalQuantity === 1 ? "item" : "items"} ready for checkout.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isSyncing && (
              <span className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-3 py-1.5 text-xs font-medium text-[#71717A]">
                Syncing cart...
              </span>
            )}
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#71717A] transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                Clear Cart
              </button>
            )}
            <Link
              href="/products"
              className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
            >
              Continue Shopping →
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

        {items.length === 0 ? (
          <EmptyState
            icon="cart"
            title="Your shopping cart is empty"
            description="Looks like you have not added any products yet. Explore our latest electronics, audio gear, footwear, and lifestyle essentials."
            actionLabel="Explore Products"
            actionHref="/products"
            secondaryLabel="View Wishlist"
            secondaryHref="/wishlist"
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            {/* Cart Items List */}
            <section aria-label="Cart items" className="space-y-4">
              {items.map((item) => {
                const maxStock = Math.max(0, item.stock);
                const isOutOfStock = maxStock === 0;
                const atMaxStock = item.quantity >= maxStock;

                return (
                  <article
                    key={`${item.productId}::${item.variant || "Standard"}`}
                    className="flex flex-col gap-5 rounded-2xl border border-[#E4E4E7] bg-white p-5 transition hover:border-zinc-300 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/products/${item.productId}`}
                      className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F8F8F8]"
                    >
                      <SafeProductImage
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover object-center"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/products/${item.productId}`}
                            className="text-base font-semibold text-[#18181B] transition hover:text-amber-600"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-1 text-xs font-medium text-[#71717A]">
                            Variant: {item.variant || "Standard"}
                          </p>
                        </div>

                        <p className="text-base font-bold text-[#18181B]">
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </p>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                        <span className="text-[#71717A]">
                          ₹{item.price.toLocaleString("en-IN")} each
                        </span>
                        <span className="text-[#E4E4E7]">•</span>
                        {isOutOfStock ? (
                          <span className="font-semibold text-red-600">
                            Out of stock
                          </span>
                        ) : (
                          <span className="font-medium text-emerald-700">
                            {maxStock} in stock
                          </span>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-lg border border-[#E4E4E7] bg-[#F8F8F8]">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() =>
                                decreaseQuantity(item.productId, item.variant)
                              }
                              className="px-3 py-1.5 text-sm font-semibold text-[#18181B] transition hover:bg-zinc-200/60"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min={1}
                              max={Math.max(1, maxStock)}
                              aria-label={`Quantity of ${item.name}`}
                              value={item.quantity}
                              disabled={isOutOfStock}
                              onChange={(e) => {
                                const parsed = Number.parseInt(
                                  e.target.value,
                                  10
                                );
                                if (Number.isNaN(parsed)) return;
                                updateQuantity(
                                  item.productId,
                                  item.variant,
                                  parsed
                                );
                              }}
                              className="w-12 border-x border-[#E4E4E7] bg-white py-1.5 text-center text-sm font-semibold text-[#18181B] outline-none"
                            />
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              disabled={isOutOfStock || atMaxStock}
                              onClick={() =>
                                increaseQuantity(item.productId, item.variant)
                              }
                              className="px-3 py-1.5 text-sm font-semibold text-[#18181B] transition hover:bg-zinc-200/60 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>

                          {atMaxStock && !isOutOfStock && (
                            <span className="text-[11px] font-medium text-amber-700">
                              Max available reached
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeItem(item.productId, item.variant)
                          }
                          className="text-xs font-semibold text-[#71717A] transition hover:text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            {/* Order Summary */}
            <aside className="h-fit rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
              <h2 className="text-lg font-bold text-[#18181B]">
                Order Summary
              </h2>

              <div className="mt-5 space-y-3 border-b border-[#E4E4E7] pb-5 text-sm">
                <div className="flex items-center justify-between text-[#71717A]">
                  <span>Subtotal ({totalQuantity} items)</span>
                  <span className="font-semibold text-[#18181B]">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[#71717A]">
                  <span>Delivery Charges</span>
                  <span
                    className={`font-semibold ${
                      shipping === 0 ? "text-emerald-700" : "text-[#18181B]"
                    }`}
                  >
                    {shipping === 0
                      ? "FREE"
                      : `₹${shipping.toLocaleString("en-IN")}`}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between">
                <span className="text-base font-bold text-[#18181B]">
                  Estimated Total
                </span>
                <span className="text-2xl font-bold text-[#18181B]">
                  ₹{total.toLocaleString("en-IN")}
                </span>
              </div>

              {amountToFreeShipping > 0 ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  Add ₹{amountToFreeShipping.toLocaleString("en-IN")} more to
                  unlock free delivery (orders ₹
                  {FREE_SHIPPING_THRESHOLD.toLocaleString("en-IN")}+).
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  Your order qualifies for complimentary standard delivery.
                </div>
              )}

              <Link
                href="/checkout"
                className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#FBBF24] px-6 py-3.5 text-sm font-bold text-black transition hover:bg-amber-300"
              >
                Proceed to Checkout →
              </Link>

              <p className="mt-3 text-center text-xs text-[#71717A]">
                Cash on Delivery (COD) available • Final stock &amp; price
                verified at checkout
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
