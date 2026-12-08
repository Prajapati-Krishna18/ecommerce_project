import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import SafeProductImage from "@/components/store/safe-product-image";
import { OrdersSkeleton } from "@/components/store/store-skeletons";
import { requireUser } from "@/lib/auth-helpers";
import {
  formatOrderStatusLabel,
  ORDER_STATUS_BADGE_STYLES,
} from "@/lib/order-status";
import { getUserOrderByIdOrNumber } from "@/lib/orders-service";
import OrderActionsClient from "./order-actions-client";

const trackingSteps = [
  {
    status: "PENDING",
    title: "Order Placed",
    description: "Your COD order has been received and recorded.",
  },
  {
    status: "CONFIRMED",
    title: "Order Confirmed",
    description: "Your items are confirmed and being prepared.",
  },
  {
    status: "SHIPPED",
    title: "Order Shipped",
    description: "Your package is on the way to your delivery address.",
  },
  {
    status: "DELIVERED",
    title: "Delivered",
    description: "Your package has been delivered.",
  },
] as const;

const progressOrder = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];

async function OrderDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const user = await requireUser(`/orders/${id}`);
  const order = await getUserOrderByIdOrNumber(user.id, id);

  if (!order) {
    notFound();
  }

  const currentStep = progressOrder.indexOf(order.orderStatus);
  const isTerminalInterruption = [
    "CANCELLED",
    "REJECTED",
    "RETURN_REQUESTED",
    "RETURNED",
    "RETURN_REJECTED",
  ].includes(order.orderStatus);

  const formattedDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`;

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex flex-wrap items-center gap-2 text-xs font-medium text-[#71717A]"
        >
          <Link href="/" className="transition hover:text-[#18181B]">
            Home
          </Link>
          <span>/</span>
          <Link href="/orders" className="transition hover:text-[#18181B]">
            My Orders
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#18181B]">
            {order.orderNumber}
          </span>
        </nav>

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Order Snapshot
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              Order Details<span className="text-[#FBBF24]">.</span>
            </h1>

            <p className="mt-2 text-sm text-[#71717A]">
              Order Number:{" "}
              <span className="font-semibold text-[#18181B]">
                {order.orderNumber}
              </span>{" "}
              · Placed on {formattedDate}
            </p>
          </div>

          <Link
            href="/orders"
            className="w-fit rounded-full border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            ← Back to Orders
          </Link>
        </div>

        {/* Light Theme Status Banner */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 sm:p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[2px] text-amber-600">
              Current Order Status
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold text-[#18181B]">
                {formatOrderStatusLabel(order.orderStatus)}
              </h2>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold tracking-wider ${ORDER_STATUS_BADGE_STYLES[order.orderStatus]}`}
              >
                {order.paymentMethod} · {order.paymentStatus}
              </span>
            </div>

            <p className="mt-2 text-sm text-[#71717A]">
              {order.totalQuantity} {order.totalQuantity === 1 ? "item" : "items"}{" "}
              · Total {formatPrice(order.total)}
            </p>
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#FBBF24] bg-amber-50 text-lg font-bold text-[#18181B]">
            {order.orderStatus === "DELIVERED"
              ? "✓"
              : order.orderStatus === "CANCELLED" ||
                  order.orderStatus === "REJECTED"
                ? "×"
                : "•"}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Left Content */}
          <div className="space-y-8">
            {/* Tracking Timeline */}
            <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#18181B]">
                Order Progress
              </h2>
              <p className="mt-1.5 text-sm text-[#71717A]">
                Real-time fulfillment status for your NOVA Store order.
              </p>

              {isTerminalInterruption ? (
                <div className="mt-6 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-5">
                  <p className="font-bold text-[#18181B]">
                    Status: {formatOrderStatusLabel(order.orderStatus)}
                  </p>
                  <p className="mt-1.5 text-sm text-[#71717A]">
                    {order.orderStatus === "RETURN_REQUESTED"
                      ? "Your return request has been recorded and will be reviewed."
                      : order.orderStatus === "RETURNED"
                        ? "Your returned items have been processed."
                        : "This order is no longer moving through standard delivery."}
                  </p>
                  {order.statusReason && (
                    <p className="mt-2 text-xs font-medium text-[#18181B]">
                      Reason: {order.statusReason}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-8">
                  {trackingSteps.map((step, index) => {
                    const completed = index <= currentStep;

                    return (
                      <div key={step.status} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                              completed
                                ? "bg-[#FBBF24] text-black"
                                : "border border-[#E4E4E7] bg-[#F8F8F8] text-[#71717A]"
                            }`}
                          >
                            {completed ? "✓" : index + 1}
                          </div>

                          {index !== trackingSteps.length - 1 && (
                            <div
                              className={`my-1 h-12 w-0.5 ${
                                index < currentStep
                                  ? "bg-[#FBBF24]"
                                  : "bg-[#E4E4E7]"
                              }`}
                            />
                          )}
                        </div>

                        <div className="pb-8">
                          <h3
                            className={`font-bold ${
                              completed ? "text-[#18181B]" : "text-[#71717A]"
                            }`}
                          >
                            {step.title}
                          </h3>
                          <p className="mt-1 text-sm text-[#71717A]">
                            {step.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {order.statusHistory.length > 0 && (
                <div className="mt-6 border-t border-[#E4E4E7] pt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#71717A]">
                    Status History
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-xs">
                    {order.statusHistory.map((entry, idx) => (
                      <li
                        key={`${entry.status}-${entry.changedAt}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-3.5 py-2"
                      >
                        <div>
                          <span className="font-bold text-[#18181B]">
                            {formatOrderStatusLabel(entry.status)}
                          </span>
                          {entry.note && (
                            <span className="ml-2 text-[#71717A]">
                              — {entry.note}
                            </span>
                          )}
                        </div>
                        <span className="text-[#71717A]">
                          {new Date(entry.changedAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Ordered Products Snapshot */}
            <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#18181B]">
                Ordered Products ({order.items.length})
              </h2>

              <div className="mt-6 divide-y divide-[#E4E4E7]">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center gap-5 py-5 first:pt-0 last:pb-0"
                  >
                    <Link
                      href={`/products/${item.productId}`}
                      className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F8F8F8]"
                    >
                      <SafeProductImage
                        src={item.productImage}
                        alt={item.productName}
                        className="h-full w-full object-cover object-center"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${item.productId}`}
                        className="font-bold text-[#18181B] transition hover:text-amber-600"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-xs text-[#71717A]">
                        Variant: {item.variant}
                      </p>
                      <p className="mt-1 text-xs text-[#71717A]">
                        Unit Price: {formatPrice(item.price)} × Quantity:{" "}
                        {item.quantity}
                      </p>
                    </div>

                    <p className="text-base font-bold text-[#18181B]">
                      {formatPrice(item.itemSubtotal)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Delivery Address Snapshot */}
            <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-[#18181B]">
                Delivery Address
              </h2>

              <div className="mt-4 space-y-1.5 text-sm text-[#71717A]">
                <p className="font-bold text-[#18181B]">
                  {order.shippingAddress.fullName}
                </p>
                <p>{order.shippingAddress.street}</p>
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.state} -{" "}
                  {order.shippingAddress.postalCode}
                </p>
                <p>{order.shippingAddress.country}</p>
                <p className="pt-1 font-medium text-[#18181B]">
                  Phone: {order.shippingAddress.phone}
                </p>
                {order.customerEmail && (
                  <p className="text-xs text-[#71717A]">
                    Email: {order.customerEmail}
                  </p>
                )}
                {order.deliveryInstructions && (
                  <p className="mt-3 rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-3.5 py-2.5 text-xs text-[#18181B]">
                    Delivery Note: {order.deliveryInstructions}
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-6">
            {/* Price Summary */}
            <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
              <h2 className="text-lg font-bold text-[#18181B]">
                Order Summary
              </h2>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-[#71717A]">
                  <span>Items Subtotal</span>
                  <span className="font-semibold text-[#18181B]">
                    {formatPrice(order.subtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-[#71717A]">
                  <span>Delivery Charge</span>
                  <span className="font-semibold text-[#18181B]">
                    {order.shippingCharge === 0
                      ? "FREE"
                      : formatPrice(order.shippingCharge)}
                  </span>
                </div>

                <div className="border-t border-[#E4E4E7] pt-3">
                  <div className="flex justify-between text-base font-bold text-[#18181B]">
                    <span>Final Total</span>
                    <span>{formatPrice(order.total)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2 rounded-xl border border-[#E4E4E7] bg-white p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A]">Payment Method</span>
                  <span className="font-bold text-[#18181B]">
                    Cash on Delivery ({order.paymentMethod})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A]">Payment Status</span>
                  <span className="font-semibold text-[#18181B]">
                    {order.paymentStatus}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A]">Order Status</span>
                  <span className="font-semibold text-[#18181B]">
                    {formatOrderStatusLabel(order.orderStatus)}
                  </span>
                </div>
              </div>
            </section>

            {/* User Status Transitions */}
            <OrderActionsClient
              orderId={order.id}
              orderStatus={order.orderStatus}
              deliveredAt={order.deliveredAt}
            />

            {/* Support */}
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <h3 className="font-bold text-[#18181B]">Need Help?</h3>
              <p className="mt-2 text-sm leading-6 text-[#71717A]">
                Have a question about this order? Our support team is happy to
                assist.
              </p>
              <Link
                href="/contact"
                className="mt-4 inline-block text-sm font-bold text-[#18181B] underline decoration-[#FBBF24] underline-offset-4 hover:text-amber-700"
              >
                Contact Support →
              </Link>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrderDetailsContent params={params} />
    </Suspense>
  );
}
