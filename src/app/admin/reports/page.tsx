import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import {
  formatOrderStatusLabel,
  ORDER_STATUS_BADGE_STYLES,
  ORDER_STATUSES,
} from "@/lib/order-status";
import {
  getAdminRevenueReport,
  type ReportDateRange,
} from "@/lib/orders-service";

const RANGE_OPTIONS: Array<{ value: ReportDateRange; label: string }> = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "all", label: "All Time" },
];

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await connection();
  await requireAdmin("/admin/reports");
  const resolvedParams = await searchParams;
  const report = await getAdminRevenueReport(resolvedParams.range);

  return (
    <div className="space-y-8">
      {/* Header + Date Range Switcher */}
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

        <div className="flex flex-wrap items-center gap-3">
          <nav
            aria-label="Report date range"
            className="flex flex-wrap gap-1.5 rounded-xl border border-[#E4E4E7] bg-white p-1"
          >
            {RANGE_OPTIONS.map((option) => {
              const active = report.range === option.value;
              return (
                <Link
                  key={option.value}
                  href={`/admin/reports?range=${option.value}`}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#FBBF24] text-black"
                      : "text-[#71717A] hover:text-[#18181B]"
                  }`}
                >
                  {option.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/admin/orders"
            className="rounded-lg bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            Manage Orders →
          </Link>
        </div>
      </section>

      {/* Primary KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Net Ledger Revenue
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700 sm:text-3xl">
            ₹{report.netRevenue.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            Sales minus refunds ({RANGE_OPTIONS.find((r) => r.value === report.range)?.label})
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Gross COD Sales
          </p>
          <p className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
            ₹{report.grossSales.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            {report.saleCount} sale ledger entry(s)
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Refunds Deducted
          </p>
          <p className="mt-2 text-2xl font-bold text-red-600 sm:text-3xl">
            -₹{report.totalRefunds.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            {report.refundCount} returned order refund(s)
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Active COD Pipeline
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-600 sm:text-3xl">
            ₹{report.pendingCodPipeline.toLocaleString("en-IN")}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            Pending, confirmed &amp; shipped
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Orders in Range
          </p>
          <p className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
            {report.totalOrders}
          </p>
          <p className="mt-2 text-xs text-[#71717A]">
            {report.deliveredOrdersCount} delivered · {report.cancelledOrReturnedCount} cancelled/returned ·{" "}
            {report.activeProductsCount} active SKUs
          </p>
        </div>
      </section>

      {/* Status Distribution & Recent Ledger */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
          <h2 className="text-lg font-bold text-[#18181B]">
            Orders by Status ({RANGE_OPTIONS.find((r) => r.value === report.range)?.label})
          </h2>
          <div className="mt-5 space-y-3">
            {ORDER_STATUSES.map((status) => {
              const count = report.statusCounts[status] ?? 0;
              const percentage =
                report.totalOrders > 0
                  ? Math.round((count / report.totalOrders) * 100)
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
              Revenue Ledger ({RANGE_OPTIONS.find((r) => r.value === report.range)?.label})
            </h2>
            <span className="text-xs font-semibold text-[#71717A]">
              Full range net: ₹{report.netRevenue.toLocaleString("en-IN")}
            </span>
          </div>

          {report.recentLedgerEntries.length === 0 ? (
            <div className="mt-6 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 text-center text-sm text-[#71717A]">
              No revenue ledger entries recorded in this date range. Entries are
              created automatically when COD orders are marked DELIVERED or RETURNED.
            </div>
          ) : (
            <div className="mt-5 divide-y divide-[#E4E4E7]">
              {report.recentLedgerEntries.map((entry) => (
                <div
                  key={entry.id}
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

export default function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
      }
    >
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
