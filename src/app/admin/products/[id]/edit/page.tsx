import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import { getProductByIdForAdminFromDB } from "@/lib/products-service";
import ProductForm from "@/components/admin/product-form";

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminEditProductPage({
  params,
}: EditProductPageProps) {
  const { id } = await params;
  await requireAdmin(`/admin/products/${id}/edit`);
  await connection();

  const product = await getProductByIdForAdminFromDB(id);
  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Edit Catalog Item
          </p>
          <h1 className="mt-1.5 text-2xl font-bold text-[#18181B] sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-1 text-xs text-[#71717A]">
            SKU: {product.sku} · ID: {product.id}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href={`/products/${product.id}`}
            className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
          >
            View Storefront
          </Link>
          <Link
            href="/admin/products"
            className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
          >
            ← Back to Products
          </Link>
        </div>
      </div>

      <ProductForm mode="edit" initialProduct={product} />
    </div>
  );
}
