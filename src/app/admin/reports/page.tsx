import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import {
  formatOrderStatusLabel,
  ORDER_STATUS_BADGE_STYLES,
  ORDER_STATUSES,
} from "@/lib/order-status";
import Order from "@/models/Order";
import Product from "@/models/Product";
import RevenueEntry from "@/models/RevenueEntry";

export default async function AdminReportsPage() {
  await connection();
  await requireAdmin("/admin/reports");
  await connectDB();

  const [allOrders, revenueEntries, activeProductsCount] = await Promise.all([
    Order.find({})
      .select(
        "orderNumber orderStatus paymentStatus total subtotal createdAt items"
      )
      .sort({ createdAt: -1 })
      .lean(),
    RevenueEntry.find({}).sort({ createdAt: -1 }).limit(15).lean(),
    Product.countDocuments({ isActive: true }),
  ]);

  let deliveredRevenue = 0;
  let pendingCodPipeline = 0;
  let deliveredCount = 0;
  let cancelledOrRejectedCount = 0;
  const statusCounts: Record<string, number> = {};

  for (const status of ORDER_STATUSES) {
    statusCounts[status] = 0;
  }

  for (const order of allOrders) {
    statusCounts[order.orderStatus] = (statusCounts[order.orderStatus] ?? 0) + 1;

    if (order.orderStatus === "DELIVERED") {
      deliveredRevenue += order.total;
      deliveredCount += 1;
    } else if (
      order.orderStatus === "PENDING" ||
      order.orderStatus === "CONFIRMED" ||
      order.orderStatus === "SHIPPED"
    ) {
      pendingCodPipeline += order.total;
    } else if (
      order.orderStatus === "CANCELLED" ||
      order.orderStatus === "REJECTED" ||
      order.orderStatus === "RETURNED"
    ) {
      cancelledOrRejectedCount += 1;
    }
  }

  const netLedgerAmount = revenueEntries.reduce(
    (sum, entry) => sum + entry.amount,
    0
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Analytics &amp; Ledger
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
            Revenue &amp; Order Reports<span className="text-[#FBBF24]">.</span>
          </h1>
          <p className="mt-2 text-sm text-[#71717A]">
            Live store revenue metrics, COD fulfillment pipeline, and ledger
            entries aggregated from MongoDB.
          </p>
        </div>

        <Link
          href="/admin/orders"
          className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          Manage Orders →
        </Link>
      </section>

      {/* Primary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Delivered COD Revenue
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            ₹{deliveredRevenue.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            {deliveredCount} delivered order(s)
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Active COD Pipeline
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            ₹{pendingCodPipeline.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            Pending, confirmed &amp; shipped
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Total Orders
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {allOrders.length}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            {cancelledOrRejectedCount} cancelled / returned
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Active Catalog Items
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {activeProductsCount}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">Published products</p>
        </div>
      </section>

      {/* Status Distribution & Recent Ledger */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
          <h2 className="text-lg font-bold text-[#18181B]">
            Orders by Status
          </h2>
          <div className="mt-5 space-y-3">
            {ORDER_STATUSES.map((status) => {
              const count = statusCounts[status] ?? 0;
              const percentage =
                allOrders.length > 0
                  ? Math.round((count / allOrders.length) * 100)
                  : 0;

              return (
                <div key={status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${ORDER_STATUS_BADGE_STYLES[status]}`}
                    >
                      {formatOrderStatusLabel(status)}
                    </span>
                    <span className="font-semibold text-[#18181B]">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#F8F8F8]">
                    <div
                      className="h-full rounded-full bg-[#FBBF24]"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#18181B]">
              Recent Revenue Ledger
            </h2>
            <span className="text-xs font-semibold text-[#71717A]">
              Net shown: ₹{netLedgerAmount.toLocaleString("en-IN")}
            </span>
          </div>

          {revenueEntries.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 text-center text-sm text-[#71717A]">
              No revenue ledger entries recorded yet. Entries are created
              automatically when COD orders are marked DELIVERED or RETURNED.
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#E4E4E7]">
              {revenueEntries.map((entry) => (
                <div
                  key={entry._id.toString()}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#18181B]">
                      {entry.description}
                    </p>
                    <p className="text-xs text-[#71717A]">
                      {entry.type} ·{" "}
                      {new Date(entry.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <span
                    className={`font-bold ${
                      entry.amount >= 0 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {entry.amount >= 0 ? "+" : ""}₹
                    {entry.amount.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
