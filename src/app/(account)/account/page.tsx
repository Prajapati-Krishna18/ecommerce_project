import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { logoutAction } from "@/actions/auth.action";
import { OrdersSkeleton } from "@/components/store/store-skeletons";
import { requireUser } from "@/lib/auth-helpers";
import {
  formatOrderStatusLabel,
  ORDER_STATUS_BADGE_STYLES,
} from "@/lib/order-status";
import { getUserAccountDashboardData } from "@/lib/orders-service";

const navigation = [
  { label: "Overview", href: "/account" },
  { label: "My Orders", href: "/orders" },
  { label: "My Wishlist", href: "/wishlist" },
  { label: "My Reviews", href: "/account/reviews" },
  { label: "Notifications", href: "/notifications" },
  { label: "My Profile", href: "/account/profile" },
  { label: "Addresses", href: "/account/addresses" },
];

async function AccountDashboardContent() {
  await connection();
  const user = await requireUser("/account");
  const dashboard = await getUserAccountDashboardData(user.id);
  const initial = user.name.trim().charAt(0).toUpperCase() || "N";
  const defaultAddress =
    dashboard.addresses.find((addr) => addr.isDefault) ??
    dashboard.addresses[0];

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {/* Heading */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Customer Dashboard
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              My Account<span className="text-[#FBBF24]">.</span>
            </h1>

            <p className="mt-2 text-sm text-[#71717A]">
              Manage your profile, orders and shopping preferences.
            </p>
          </div>

          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
            >
              Open Admin Dashboard →
            </Link>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
          {/* Sidebar */}
          <aside className="h-fit rounded-2xl border border-[#E4E4E7] bg-white p-5">
            <div className="mb-6 flex items-center gap-3 border-b border-[#E4E4E7] pb-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FBBF24] text-lg font-bold text-black">
                {initial}
              </div>

              <div className="min-w-0">
                <h2 className="truncate font-bold text-[#18181B]">
                  {user.name}
                </h2>
                <p className="truncate text-xs text-[#71717A]">{user.email}</p>
              </div>
            </div>

            <nav className="space-y-2">
              {navigation.map((item, index) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    index === 0
                      ? "bg-[#FBBF24] text-black"
                      : "text-[#71717A] hover:bg-[#F8F8F8] hover:text-[#18181B]"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mt-6 border-t border-[#E4E4E7] pt-5">
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Sign Out
                </button>
              </form>
            </div>
          </aside>

          {/* Dashboard Content */}
          <section className="space-y-8">
            {/* Welcome Card */}
            <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-7 sm:p-10">
              <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
                NOVA Membership
              </p>

              <h2 className="mt-4 text-2xl font-bold text-[#18181B] sm:text-3xl">
                Hello, {user.name}!
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-7 text-[#71717A]">
                Welcome to your personal shopping space. Review your live order
                totals, track deliveries, and manage your saved addresses.
              </p>

              <Link
                href="/products"
                className="mt-6 inline-flex rounded-full bg-[#FBBF24] px-6 py-3 text-sm font-bold text-black transition hover:bg-amber-300"
              >
                Explore Collection →
              </Link>
            </div>

            {/* Real Database Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <p className="text-sm text-[#71717A]">Total Orders</p>
                <h3 className="mt-3 text-3xl font-bold text-[#18181B]">
                  {dashboard.totalOrders}
                </h3>
                <p className="mt-2 text-xs text-[#71717A]">
                  Recorded in your account
                </p>
              </div>

              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <p className="text-sm text-[#71717A]">Pending Orders</p>
                <h3 className="mt-3 text-3xl font-bold text-[#18181B]">
                  {dashboard.pendingOrders}
                </h3>
                <p className="mt-2 text-xs font-medium text-amber-600">
                  Awaiting confirmation
                </p>
              </div>

              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <p className="text-sm text-[#71717A]">Delivered Orders</p>
                <h3 className="mt-3 text-3xl font-bold text-[#18181B]">
                  {dashboard.deliveredOrders}
                </h3>
                <p className="mt-2 text-xs font-medium text-emerald-700">
                  Completed deliveries
                </p>
              </div>

              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <p className="text-sm text-[#71717A]">Saved Wishlist</p>
                <h3 className="mt-3 text-3xl font-bold text-[#18181B]">
                  {dashboard.wishlistCount}
                </h3>
                <Link
                  href="/wishlist"
                  className="mt-2 inline-block text-xs font-semibold text-[#18181B] underline underline-offset-4 hover:text-amber-600"
                >
                  View Wishlist →
                </Link>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] p-6">
                <div>
                  <h2 className="text-xl font-bold text-[#18181B]">
                    Recent Orders
                  </h2>
                  <p className="mt-1 text-xs text-[#71717A]">
                    Your latest purchases from NOVA Store
                  </p>
                </div>

                <Link
                  href="/orders"
                  className="text-sm font-bold text-[#18181B] underline underline-offset-4 hover:text-amber-600"
                >
                  View All Orders →
                </Link>
              </div>

              {dashboard.recentOrders.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-semibold text-[#18181B]">
                    No orders placed yet
                  </p>
                  <p className="mt-1.5 text-xs text-[#71717A]">
                    Your placed Cash on Delivery orders will appear here.
                  </p>
                  <Link
                    href="/products"
                    className="mt-4 inline-flex rounded-lg bg-[#FBBF24] px-5 py-2.5 text-xs font-bold text-black transition hover:bg-amber-300"
                  >
                    Start Shopping →
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-[#E4E4E7]">
                  {dashboard.recentOrders.map((order) => {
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
                      <div
                        key={order.id}
                        className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#71717A]">
                            {order.orderNumber}
                          </p>

                          <h3 className="mt-1.5 font-bold text-[#18181B]">
                            {leadItem?.productName ?? "Order"}
                            {extraCount > 0 ? ` + ${extraCount} more` : ""}
                          </h3>

                          <p className="mt-1 text-xs text-[#71717A]">
                            {formattedDate} · {order.paymentMethod}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-5 sm:justify-end">
                          <div>
                            <p className="font-bold text-[#18181B]">
                              ₹{order.total.toLocaleString("en-IN")}
                            </p>

                            <span
                              className={`mt-2 inline-block rounded-full px-3 py-1 text-[10px] font-bold tracking-wider ${ORDER_STATUS_BADGE_STYLES[order.orderStatus]}`}
                            >
                              {formatOrderStatusLabel(order.orderStatus)}
                            </span>
                          </div>

                          <Link
                            href={`/orders/${order.id}`}
                            className="rounded-full border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                          >
                            Details →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Account Information */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <h3 className="font-bold text-[#18181B]">
                  Account Information
                </h3>

                <p className="mt-4 text-xs text-[#71717A]">Full Name</p>
                <p className="mt-1 text-sm font-semibold text-[#18181B]">
                  {user.name}
                </p>

                <p className="mt-3 text-xs text-[#71717A]">Email Address</p>
                <p className="mt-1 text-sm font-medium text-[#18181B]">
                  {user.email}
                </p>

                {dashboard.phone && (
                  <>
                    <p className="mt-3 text-xs text-[#71717A]">Phone</p>
                    <p className="mt-1 text-sm font-medium text-[#18181B]">
                      {dashboard.phone}
                    </p>
                  </>
                )}

                <Link
                  href="/account/profile"
                  className="mt-5 inline-block text-xs font-bold text-[#18181B] underline decoration-[#FBBF24] underline-offset-4 hover:text-amber-600"
                >
                  Edit Profile →
                </Link>
              </div>

              <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <h3 className="font-bold text-[#18181B]">
                  Saved Delivery Addresses ({dashboard.addresses.length})
                </h3>

                {defaultAddress ? (
                  <div className="mt-4 space-y-1 text-sm text-[#71717A]">
                    <p className="font-semibold text-[#18181B]">
                      {defaultAddress.label} · {defaultAddress.fullName}
                    </p>
                    <p>{defaultAddress.street}</p>
                    <p>
                      {defaultAddress.city}, {defaultAddress.state} -{" "}
                      {defaultAddress.postalCode}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm leading-6 text-[#71717A]">
                    Save a delivery address for faster Cash on Delivery
                    checkout.
                  </p>
                )}

                <Link
                  href="/account/addresses"
                  className="mt-5 inline-block text-xs font-bold text-[#18181B] underline decoration-[#FBBF24] underline-offset-4 hover:text-amber-600"
                >
                  Manage Addresses →
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <AccountDashboardContent />
    </Suspense>
  );
}
