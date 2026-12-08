import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getAdminCategoriesStats } from "@/app/api/admin/categories/route";
import { requireAdmin } from "@/lib/auth-helpers";

async function AdminCategoriesContent() {
  await connection();
  await requireAdmin("/admin/categories");
  const categories = await getAdminCategoriesStats();

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Catalog Taxonomy
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
            Categories Overview<span className="text-[#FBBF24]">.</span>
          </h1>
          <p className="mt-2 text-sm text-[#71717A]">
            Live product distribution, stock depth, and storefront category
            health from MongoDB.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          + Add Product to Category
        </Link>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {categories.map((cat) => (
          <article
            key={cat.slug}
            className="flex flex-col justify-between rounded-2xl border border-[#E4E4E7] bg-white p-6"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#18181B]">
                    {cat.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#71717A]">
                    Slug: <code>/categories/{cat.slug}</code>
                  </p>
                </div>

                <span className="rounded-full border border-[#FBBF24] bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  {cat.totalProducts} SKUs ({cat.activeProducts} active)
                </span>
              </div>

              <p className="mt-3 text-sm leading-6 text-[#71717A]">
                {cat.description}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 text-center">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-[#71717A]">
                    Units in Stock
                  </p>
                  <p className="mt-1 text-lg font-bold text-[#18181B]">
                    {cat.totalStockUnits}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-[#71717A]">
                    Low Stock
                  </p>
                  <p className="mt-1 text-lg font-bold text-amber-600">
                    {cat.lowStockProducts}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-[#71717A]">
                    Out of Stock
                  </p>
                  <p className="mt-1 text-lg font-bold text-red-600">
                    {cat.outOfStockProducts}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#71717A]">
                  Subcategories
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {cat.subCategories.map((sub) => (
                    <Link
                      key={sub.slug}
                      href={`/categories/${cat.slug}/${sub.slug}`}
                      className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                    >
                      {sub.name}{" "}
                      <span className="text-[#71717A]">
                        ({sub.productCount})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-[#E4E4E7] pt-4">
              <Link
                href={`/admin/products?category=${encodeURIComponent(cat.slug)}`}
                className="rounded-lg bg-[#18181B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                Manage Category Products →
              </Link>
              <Link
                href={`/categories/${cat.slug}`}
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
              >
                View Storefront Page
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-72 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
      }
    >
      <AdminCategoriesContent />
    </Suspense>
  );
}
