import Link from "next/link";

export default function AdminEditProductNotFound() {
  return (
    <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-8 text-center sm:p-12">
      <span className="inline-block rounded-md bg-[#FBBF24] px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">
        Product Not Found
      </span>

      <h1 className="mt-4 text-2xl font-bold text-[#18181B]">
        Unable to locate this product
      </h1>

      <p className="mx-auto mt-2 max-w-md text-sm text-[#71717A]">
        The product ID may be invalid or the product may have been deleted from
        the catalog.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/admin/products"
          className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          ← Back to Admin Products
        </Link>
        <Link
          href="/admin/products/new"
          className="rounded-lg border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
        >
          + Add Product
        </Link>
      </div>
    </section>
  );
}
