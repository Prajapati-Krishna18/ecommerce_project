import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import { LOW_STOCK_THRESHOLD } from "@/lib/product-constants";
import {
  getAdminProductStats,
  queryProductsFromDB,
} from "@/lib/products-service";
import Order from "@/models/Order";
import User from "@/models/User";
import SafeProductImage from "@/components/store/safe-product-image";

export default async function AdminDashboardPage() {
  const admin = await requireAdmin("/admin");
  await connection();
  await connectDB();

  const [productStats, recentProductsResult, userCount, orderCount] =
    await Promise.all([
      getAdminProductStats(),
      queryProductsFromDB({
        includeInactive: true,
        page: 1,
        limit: 5,
        sort: "newest",
      }),
      User.countDocuments(),
      Order.countDocuments(),
    ]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Protected Admin Portal
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#18181B]">
            Admin Overview<span className="text-[#FBBF24]">.</span>
          </h1>
          <p className="mt-2 text-sm text-[#71717A]">
            Signed in as {admin.name} ({admin.role}). Monitor product inventory,
            users, and orders in real time.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/products"
            className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
          >
            View Products
          </Link>
          <Link
            href="/admin/products/new"
            className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            + Add Product
          </Link>
        </div>
      </section>

      {/* Product Inventory & Store Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Total Products
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {productStats.totalProducts}
          </p>
          <Link
            href="/admin/products"
            className="mt-3 inline-block text-xs font-semibold text-amber-600 hover:underline"
          >
            Manage products →
          </Link>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Low Stock (≤ {LOW_STOCK_THRESHOLD})
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {productStats.lowStockProducts}
          </p>
          <p className="mt-3 text-xs text-[#71717A]">
            Needs restock attention
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Out of Stock
          </p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            {productStats.outOfStockProducts}
          </p>
          <p className="mt-3 text-xs text-[#71717A]">Zero units available</p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Registered Users
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">{userCount}</p>
          <Link
            href="/admin/users"
            className="mt-3 inline-block text-xs font-semibold text-amber-600 hover:underline"
          >
            View users →
          </Link>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Orders
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">{orderCount}</p>
          <Link
            href="/admin/orders"
            className="mt-3 inline-block text-xs font-semibold text-amber-600 hover:underline"
          >
            Manage orders →
          </Link>
        </div>
      </section>

      {/* Recent Products Quick List */}
      <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] p-6">
          <div>
            <h2 className="text-lg font-bold text-[#18181B]">
              Recent Catalog Products
            </h2>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Latest items stored in MongoDB
            </p>
          </div>

          <Link
            href="/admin/products"
            className="text-sm font-semibold text-[#18181B] underline decoration-[#FBBF24] underline-offset-4 hover:text-amber-600"
          >
            Open Full Catalog →
          </Link>
        </div>

        {recentProductsResult.products.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#71717A]">
            No products in MongoDB yet. Click &ldquo;+ Add Product&rdquo; to
            create your first item.
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E7]">
            {recentProductsResult.products.map((product) => (
              <div
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6"
              >
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F8F8F8]">
                    <SafeProductImage
                      src={product.images[0]}
                      alt={product.name}
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-[#18181B]">
                      {product.name}
                    </p>
                    <p className="text-xs text-[#71717A]">
                      {product.category} · ₹
                      {product.price.toLocaleString("en-IN")} · {product.stock}{" "}
                      in stock
                    </p>
                  </div>
                </div>

                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                >
                  Edit →
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
