import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import SafeProductImage from "@/components/store/safe-product-image";
import { OrdersSkeleton } from "@/components/store/store-skeletons";
import { requireUser } from "@/lib/auth-helpers";
import { getUserOrderByIdOrNumber } from "@/lib/orders-service";

async function CheckoutSuccessContent({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  await connection();
  const { order: orderParam } = await searchParams;
  const user = await requireUser("/orders");

  if (!orderParam?.trim()) {
    redirect("/orders");
  }

  const order = await getUserOrderByIdOrNumber(user.id, orderParam.trim());
  if (!order) {
    redirect("/orders");
  }

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-3xl px-5 py-14 lg:px-8">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-8 shadow-sm sm:p-10">
          <span className="inline-flex rounded-full border border-[#FBBF24] bg-amber-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
            Cash on Delivery Order Placed
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#18181B]">
            Thank you for your order<span className="text-[#FBBF24]">.</span>
          </h1>
          <p className="mt-2 text-sm text-[#71717A]">
            Order{" "}
            <span className="font-semibold text-[#18181B]">
              {order.orderNumber}
            </span>{" "}
            has been saved with status{" "}
            <span className="font-semibold text-amber-700">
              {order.orderStatus}
            </span>{" "}
            and Cash on Delivery payment.
          </p>

          <div className="mt-8 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
              Delivery Snapshot
            </h2>
            <p className="mt-2 text-sm font-semibold text-[#18181B]">
              {order.shippingAddress.fullName}
            </p>
            <p className="mt-1 text-sm text-[#71717A]">
              {order.shippingAddress.street}, {order.shippingAddress.city},{" "}
              {order.shippingAddress.state} -{" "}
              {order.shippingAddress.postalCode}
            </p>
            <p className="mt-1 text-xs text-[#71717A]">
              Phone: {order.shippingAddress.phone}
              {order.customerEmail ? ` • Email: ${order.customerEmail}` : ""}
            </p>
            {order.deliveryInstructions && (
              <p className="mt-2 text-xs text-[#71717A]">
                Instructions: {order.deliveryInstructions}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-3 border-t border-[#E4E4E7] pt-6">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F8F8F8]">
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
                    <p className="text-xs text-[#71717A]">
                      {item.variant} • Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <p className="font-semibold text-[#18181B]">
                  ₹{item.itemSubtotal.toLocaleString("en-IN")}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-2 border-t border-[#E4E4E7] pt-5 text-sm">
            <div className="flex justify-between text-[#71717A]">
              <span>Subtotal</span>
              <span>₹{order.subtotal.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-[#71717A]">
              <span>Delivery</span>
              <span>
                {order.shippingCharge === 0
                  ? "FREE"
                  : `₹${order.shippingCharge.toLocaleString("en-IN")}`}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#18181B]">
              <span>Payable on Delivery (COD)</span>
              <span>₹{order.total.toLocaleString("en-IN")}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/orders/${order.id}`}
              className="rounded-xl bg-[#FBBF24] px-6 py-3 text-sm font-bold text-black transition hover:bg-amber-300"
            >
              View Order Details →
            </Link>
            <Link
              href="/orders"
              className="rounded-xl border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#18181B] transition hover:bg-[#F8F8F8]"
            >
              Order History
            </Link>
            <Link
              href="/products"
              className="rounded-xl border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#71717A] transition hover:text-[#18181B]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <CheckoutSuccessContent searchParams={searchParams} />
    </Suspense>
  );
}
