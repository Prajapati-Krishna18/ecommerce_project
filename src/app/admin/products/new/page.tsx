import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import ProductForm from "@/components/admin/product-form";

export default async function AdminNewProductPage() {
  await connection();
  await requireAdmin("/admin/products/new");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Catalog Administration
          </p>
          <h1 className="mt-1.5 text-2xl font-bold text-[#18181B] sm:text-3xl">
            Add New Product<span className="text-[#FBBF24]">.</span>
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Create a new product in MongoDB with pricing, stock, and image URLs.
          </p>
        </div>

        <Link
          href="/admin/products"
          className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
        >
          ← Back to Products
        </Link>
      </div>

      <ProductForm mode="create" />
    </div>
  );
}
