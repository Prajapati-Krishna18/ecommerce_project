import Link from "next/link";

export default function AdminNotFound() {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-8 text-center">
      <span className="inline-block rounded-md bg-[#FBBF24] px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">
        Not Found
      </span>
      <h1 className="mt-4 text-2xl font-bold text-[#18181B]">
        Admin resource not found
      </h1>
      <p className="mt-2 text-sm text-[#71717A]">
        The requested product, order, or management view does not exist.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/admin"
          className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          Admin Overview
        </Link>
        <Link
          href="/admin/products"
          className="rounded-lg border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B]"
        >
          Manage Products
        </Link>
      </div>
    </section>
  );
}
