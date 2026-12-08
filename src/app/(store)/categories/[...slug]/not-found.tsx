import Link from "next/link";

export default function CategoryNotFound() {
  return (
    <main className="mx-auto flex min-h-[65vh] w-full max-w-3xl items-center justify-center bg-white px-5 py-16 text-[#18181B]">
      <div className="w-full rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-8 text-center sm:p-12">
        <span className="inline-block rounded-md bg-[#FBBF24] px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">
          Category Not Found
        </span>

        <h1 className="mt-5 text-3xl font-bold text-[#18181B]">
          We could not find that category
        </h1>

        <p className="mt-3 text-sm leading-7 text-[#71717A] sm:text-base">
          The category or subcategory path you entered does not exist. Return
          to all categories or view all available products.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/categories"
            className="rounded-lg bg-[#FBBF24] px-6 py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            ← Back to All Categories
          </Link>

          <Link
            href="/products"
            className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </main>
  );
}
