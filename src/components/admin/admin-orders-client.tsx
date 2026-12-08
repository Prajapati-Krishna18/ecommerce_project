"use client";

import { useEffect, useRef, useState } from "react";
import SafeProductImage from "@/components/store/safe-product-image";
import {
  formatOrderStatusLabel,
  getAllowedAdminNextStatuses,
  ORDER_STATUS_BADGE_STYLES,
  ORDER_STATUSES,
  type OrderStatus,
} from "@/lib/order-status";
import type { OrderDTO } from "@/lib/orders-service";

type AdminOrdersResponse = {
  orders: OrderDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalOrders: number;
    pendingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
  };
};

export default function AdminOrdersClient({
  initialData,
}: {
  initialData: AdminOrdersResponse;
}) {
  const [data, setData] = useState<AdminOrdersResponse>(initialData);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState<OrderDTO | null>(
    initialData.orders[0] ?? null
  );
  const [nextStatus, setNextStatus] = useState<OrderStatus>(
    initialData.orders[0]?.orderStatus ?? "PENDING"
  );
  const [statusReason, setStatusReason] = useState(
    initialData.orders[0]?.statusReason ?? ""
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const isFirstRender = useRef(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        params.set("page", String(page));
        params.set("limit", "12");

        const res = await fetch(`/api/admin/orders?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const payload = (await res.json().catch(() => null)) as
          | (AdminOrdersResponse & { error?: string })
          | null;

        if (!res.ok || !payload) {
          throw new Error(payload?.error ?? "Unable to load orders.");
        }

        setData(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load orders."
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
  }, [search, statusFilter, page, reloadTick]);

  const handleSelectOrder = (order: OrderDTO) => {
    setSelectedOrder(order);
    setNextStatus(order.orderStatus);
    setStatusReason(order.statusReason ?? "");
    setActionMessage("");
    setErrorMessage("");
  };

  const handleUpdateOrderStatus = async () => {
    if (!selectedOrder || isUpdating) return;
    setIsUpdating(true);
    setErrorMessage("");
    setActionMessage("");

    try {
      const res = await fetch(
        `/api/admin/orders/${encodeURIComponent(selectedOrder.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderStatus: nextStatus,
            reason: statusReason.trim(),
          }),
        }
      );

      const payload = (await res.json().catch(() => null)) as {
        order?: OrderDTO;
        statusChanged?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !payload?.order) {
        setErrorMessage(payload?.error ?? "Unable to update order status.");
        return;
      }

      setSelectedOrder(payload.order);
      setNextStatus(payload.order.orderStatus);
      setStatusReason(payload.order.statusReason ?? "");
      setActionMessage(
        payload.statusChanged
          ? `Order ${payload.order.orderNumber} updated to ${formatOrderStatusLabel(payload.order.orderStatus)}.`
          : `Order ${payload.order.orderNumber} is already ${formatOrderStatusLabel(payload.order.orderStatus)}.`
      );
      setReloadTick((prev) => prev + 1);
    } catch {
      setErrorMessage("Network error while updating order status.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
          Order Fulfillment
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
          Orders Management<span className="text-[#FBBF24]">.</span>
        </h1>
        <p className="mt-2 text-sm text-[#71717A]">
          Inspect customer COD orders, track inventory deductions, and update
          fulfillment or return statuses.
        </p>
      </section>

      {/* Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Total Orders
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {data.stats.totalOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Pending
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {data.stats.pendingOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Shipped
          </p>
          <p className="mt-2 text-3xl font-bold text-blue-700">
            {data.stats.shippedOrders}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Delivered
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {data.stats.deliveredOrders}
          </p>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 sm:flex-row sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search by order number, customer name, email, or product..."
          aria-label="Search orders"
          className="flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by order status"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        >
          <option value="ALL">All Statuses</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {formatOrderStatusLabel(status)}
            </option>
          ))}
        </select>

        {(search || statusFilter !== "ALL") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("ALL");
              setPage(1);
            }}
            className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:border-[#FBBF24]"
          >
            Reset
          </button>
        )}
      </section>

      {actionMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
        >
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage("")}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        {/* Orders List */}
        <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
          <div className="border-b border-[#E4E4E7] px-5 py-4">
            <h2 className="font-bold text-[#18181B]">
              Orders ({data.totalCount})
            </h2>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-xl bg-[#F8F8F8]"
                />
              ))}
            </div>
          ) : data.orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#71717A]">
              No orders found matching your filters.
            </div>
          ) : (
            <div className="divide-y divide-[#E4E4E7]">
              {data.orders.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                const formattedDate = new Date(
                  order.createdAt
                ).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });

                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => handleSelectOrder(order)}
                    className={`w-full p-5 text-left transition ${
                      isSelected ? "bg-amber-50/60" : "hover:bg-[#F8F8F8]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#18181B]">
                        {order.orderNumber}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${ORDER_STATUS_BADGE_STYLES[order.orderStatus]}`}
                      >
                        {formatOrderStatusLabel(order.orderStatus)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#71717A]">
                      {order.shippingAddress.fullName} ({order.customerEmail || "No email"})
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs text-[#18181B]">
                      <span>
                        {order.totalQuantity} item(s) · {formattedDate}
                      </span>
                      <span className="font-bold">
                        ₹{order.total.toLocaleString("en-IN")} ({order.paymentMethod})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E4E4E7] px-5 py-3.5">
              <button
                type="button"
                disabled={data.currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] disabled:opacity-40"
              >
                ← Prev
              </button>
              <span className="text-xs text-[#71717A]">
                Page {data.currentPage} of {data.totalPages}
              </span>
              <button
                type="button"
                disabled={data.currentPage >= data.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(data.totalPages, p + 1))
                }
                className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </section>

        {/* Order Detail & Status Update Panel */}
        <section className="h-fit rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
          {selectedOrder ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E4E7] pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Order Details
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-[#18181B]">
                    {selectedOrder.orderNumber}
                  </h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${ORDER_STATUS_BADGE_STYLES[selectedOrder.orderStatus]}`}
                >
                  {formatOrderStatusLabel(selectedOrder.orderStatus)}
                </span>
              </div>

              <div className="space-y-1 text-xs text-[#71717A]">
                <p>
                  <span className="font-semibold text-[#18181B]">
                    Customer:
                  </span>{" "}
                  {selectedOrder.shippingAddress.fullName} (
                  {selectedOrder.customerEmail})
                </p>
                <p>
                  <span className="font-semibold text-[#18181B]">Phone:</span>{" "}
                  {selectedOrder.shippingAddress.phone}
                </p>
                <p>
                  <span className="font-semibold text-[#18181B]">Address:</span>{" "}
                  {selectedOrder.shippingAddress.street},{" "}
                  {selectedOrder.shippingAddress.city},{" "}
                  {selectedOrder.shippingAddress.state} -{" "}
                  {selectedOrder.shippingAddress.postalCode}
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-[#E4E4E7] bg-white p-4">
                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F8F8F8]">
                        <SafeProductImage
                          src={item.productImage}
                          alt={item.productName}
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                      <div>
                        <p className="font-semibold text-[#18181B]">
                          {item.productName}
                        </p>
                        <p className="text-[#71717A]">
                          {item.variant} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-[#18181B]">
                      ₹{item.itemSubtotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}

                <div className="flex justify-between border-t border-[#E4E4E7] pt-3 text-sm font-bold text-[#18181B]">
                  <span>Total ({selectedOrder.paymentMethod})</span>
                  <span>₹{selectedOrder.total.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="space-y-3 border-t border-[#E4E4E7] pt-4">
                <div>
                  <label
                    htmlFor="admin-order-status"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Update Order Status
                  </label>
                  <select
                    id="admin-order-status"
                    value={nextStatus}
                    onChange={(e) =>
                      setNextStatus(e.target.value as OrderStatus)
                    }
                    disabled={
                      getAllowedAdminNextStatuses(selectedOrder.orderStatus)
                        .length === 0
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24] disabled:bg-[#F8F8F8]"
                  >
                    {[
                      selectedOrder.orderStatus,
                      ...getAllowedAdminNextStatuses(selectedOrder.orderStatus),
                    ].map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {formatOrderStatusLabel(statusOption)}
                        {statusOption === selectedOrder.orderStatus
                          ? " (Current)"
                          : ""}
                      </option>
                    ))}
                  </select>
                  {getAllowedAdminNextStatuses(selectedOrder.orderStatus)
                    .length === 0 && (
                    <p className="mt-1.5 text-[11px] text-[#71717A]">
                      Order is in a final state; no further transitions allowed.
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="admin-order-reason"
                    className="block text-xs font-semibold text-[#18181B]"
                  >
                    Status Note (Optional)
                  </label>
                  <input
                    id="admin-order-reason"
                    type="text"
                    maxLength={300}
                    value={statusReason}
                    onChange={(e) => setStatusReason(e.target.value)}
                    placeholder="Dispatch tracking or cancellation/return note"
                    className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    isUpdating ||
                    getAllowedAdminNextStatuses(selectedOrder.orderStatus)
                      .length === 0
                  }
                  onClick={handleUpdateOrderStatus}
                  className="w-full rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                >
                  {isUpdating ? "Updating Order..." : "Save Order Status"}
                </button>
              </div>

              {selectedOrder.statusHistory.length > 0 && (
                <div className="border-t border-[#E4E4E7] pt-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#71717A]">
                    Status Timeline
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {selectedOrder.statusHistory.map((entry, idx) => (
                      <li
                        key={`${entry.status}-${entry.changedAt}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5"
                      >
                        <span>
                          <strong className="text-[#18181B]">
                            {formatOrderStatusLabel(entry.status)}
                          </strong>
                          {entry.note ? (
                            <span className="text-[#71717A]"> · {entry.note}</span>
                          ) : null}
                        </span>
                        <span className="text-[#71717A]">
                          {new Date(entry.changedAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-[#71717A]">
              Select an order to inspect items and update fulfillment status.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
