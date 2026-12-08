"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import EmptyState from "@/components/store/empty-state";
import SafeProductImage from "@/components/store/safe-product-image";
import {
  formatOrderStatusLabel,
  ORDER_STATUS_BADGE_STYLES,
  ORDER_STATUSES,
} from "@/lib/order-status";
import type { OrderDTO } from "@/lib/orders-service";

type OrdersData = {
  orders: OrderDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    activeOrders: number;
  };
};

type OrdersClientProps = {
  initialData: OrdersData;
};

export default function OrdersClient({ initialData }: OrdersClientProps) {
  const [data, setData] = useState<OrdersData>(initialData);
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const isFirstMount = useRef(true);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const params = new URLSearchParams();
        if (statusFilter && statusFilter !== "ALL") {
          params.set("status", statusFilter);
        }
        if (searchInput.trim()) {
          params.set("search", searchInput.trim());
        }
        params.set("page", String(page));
        params.set("limit", "10");

        const res = await fetch(`/api/orders?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const payload = (await res.json().catch(() => null)) as
          | (OrdersData & { error?: string })
          | null;

        if (!res.ok || !payload) {
          throw new Error(
            payload?.error ?? "Unable to load your order history."
          );
        }

        setData(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load your order history."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, statusFilter, page]);

  const handleResetFilters = () => {
    setSearchInput("");
    setStatusFilter("ALL");
    setPage(1);
  };

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        {/* Heading */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Your Shopping Activity
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              My Orders<span className="text-[#FBBF24]">.</span>
            </h1>
            <p className="mt-3 text-sm text-[#71717A]">
              Track your purchases, review order snapshots, and manage active
              deliveries.
            </p>
          </div>

          <Link
            href="/account"
            className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            ← Back to Account
          </Link>
        </div>

        {/* Order Statistics */}
        <div className="mb-10 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
            <p className="text-sm text-[#71717A]">Total Orders</p>
            <h2 className="mt-3 text-3xl font-bold text-[#18181B]">
              {data.stats.totalOrders}
            </h2>
            <p className="mt-2 text-xs text-[#71717A]">All recorded orders</p>
          </div>

          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
            <p className="text-sm text-[#71717A]">Delivered</p>
            <h2 className="mt-3 text-3xl font-bold text-[#18181B]">
              {data.stats.deliveredOrders}
            </h2>
            <p className="mt-2 text-xs font-medium text-emerald-700">
              Successfully delivered
            </p>
          </div>

          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
            <p className="text-sm text-[#71717A]">Active Orders</p>
            <h2 className="mt-3 text-3xl font-bold text-[#18181B]">
              {data.stats.activeOrders}
            </h2>
            <p className="mt-2 text-xs font-medium text-amber-600">
              Pending, confirmed, or shipped
            </p>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by order number (e.g. NOVA-2026) or product..."
              aria-label="Search orders"
              className="w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24] sm:max-w-sm"
            />

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by order status"
              className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-medium text-[#18181B] outline-none focus:border-[#FBBF24]"
            >
              <option value="ALL">All Statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {formatOrderStatusLabel(status)}
                </option>
              ))}
            </select>

            {(searchInput || statusFilter !== "ALL") && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#71717A] transition hover:text-[#18181B]"
              >
                Reset Filters
              </button>
            )}
          </div>

          <span className="text-xs font-medium text-[#71717A]">
            Showing {data.orders.length} of {data.totalCount} orders
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setPage((prev) => prev)}
              className="text-xs font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4 rounded-2xl border border-[#E4E4E7] bg-white p-6">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-24 animate-pulse rounded-xl bg-[#F8F8F8]"
              />
            ))}
          </div>
        ) : data.orders.length === 0 ? (
          <EmptyState
            icon="orders"
            title={
              searchInput || statusFilter !== "ALL"
                ? "No matching orders found"
                : "No orders placed yet"
            }
            description={
              searchInput || statusFilter !== "ALL"
                ? "Try clearing your search or status filter to view all orders."
                : "Once you place an order at NOVA Store, you can track shipping progress and inspect order snapshots here."
            }
            actionLabel={
              searchInput || statusFilter !== "ALL"
                ? "Clear Filters"
                : "Start Shopping →"
            }
            actionHref={
              searchInput || statusFilter !== "ALL" ? undefined : "/products"
            }
            onAction={
              searchInput || statusFilter !== "ALL"
                ? handleResetFilters
                : undefined
            }
            secondaryLabel="Browse Categories"
            secondaryHref="/categories"
          />
        ) : (
          <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] p-6">
              <div>
                <h2 className="text-xl font-bold text-[#18181B]">
                  Order History
                </h2>
                <p className="mt-1 text-xs text-[#71717A]">
                  Real-time order statuses and payment snapshots
                </p>
              </div>

              <Link
                href="/products"
                className="rounded-full bg-[#FBBF24] px-5 py-2.5 text-xs font-bold text-black transition hover:bg-amber-300"
              >
                Continue Shopping →
              </Link>
            </div>

            <div className="divide-y divide-[#E4E4E7]">
              {data.orders.map((order) => {
                const leadItem = order.items[0];
                const extraCount = Math.max(0, order.items.length - 1);
                const formattedDate = new Date(
                  order.createdAt
                ).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });

                return (
                  <article
                    key={order.id}
                    className="p-6 transition hover:bg-[#F8F8F8]"
                  >
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                      {/* Order Information */}
                      <div className="flex gap-4">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F8F8F8]">
                          <SafeProductImage
                            src={leadItem?.productImage}
                            alt={leadItem?.productName ?? order.orderNumber}
                            className="h-full w-full object-cover object-center"
                          />
                        </div>

                        <div>
                          <p className="text-xs font-bold text-[#18181B]">
                            {order.orderNumber}
                          </p>

                          <h3 className="mt-1 font-bold text-[#18181B]">
                            {leadItem?.productName ?? "Order Items"}
                            {extraCount > 0 ? ` + ${extraCount} more` : ""}
                          </h3>

                          <p className="mt-1 text-xs text-[#71717A]">
                            {order.totalQuantity}{" "}
                            {order.totalQuantity === 1 ? "item" : "items"} ·{" "}
                            {order.paymentMethod} ({order.paymentStatus})
                          </p>

                          <p className="mt-1 text-xs text-[#71717A]">
                            Ordered on {formattedDate}
                          </p>
                        </div>
                      </div>

                      {/* Status and Price */}
                      <div className="flex flex-wrap items-center justify-between gap-5 lg:justify-end">
                        <div>
                          <p className="text-xs text-[#71717A]">Order Status</p>
                          <span
                            className={`mt-2 inline-block rounded-full px-3 py-1 text-[10px] font-bold tracking-wider ${ORDER_STATUS_BADGE_STYLES[order.orderStatus]}`}
                          >
                            {formatOrderStatusLabel(order.orderStatus)}
                          </span>
                        </div>

                        <div>
                          <p className="text-xs text-[#71717A]">Total Amount</p>
                          <p className="mt-2 font-bold text-[#18181B]">
                            ₹{order.total.toLocaleString("en-IN")}
                          </p>
                        </div>

                        <Link
                          href={`/orders/${order.id}`}
                          className="rounded-full border border-[#E4E4E7] bg-white px-5 py-2.5 text-xs font-bold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                        >
                          View Details →
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {data.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E4E4E7] px-6 py-4">
                <button
                  type="button"
                  disabled={data.currentPage <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous
                </button>
                <span className="text-xs font-medium text-[#71717A]">
                  Page {data.currentPage} of {data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={data.currentPage >= data.totalPages}
                  onClick={() =>
                    setPage((prev) => Math.min(data.totalPages, prev + 1))
                  }
                  className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}
          </section>
        )}

        {/* Bottom Section */}
        <div className="mt-8 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-7 sm:flex sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#18181B]">
              Looking for something new?
            </h2>
            <p className="mt-2 text-sm text-[#71717A]">
              Discover the latest collections at NOVA Store.
            </p>
          </div>

          <Link
            href="/products"
            className="mt-5 inline-flex rounded-full bg-[#FBBF24] px-6 py-3 text-sm font-bold text-black transition hover:bg-amber-300 sm:mt-0"
          >
            Explore Products →
          </Link>
        </div>
      </div>
    </main>
  );
}
