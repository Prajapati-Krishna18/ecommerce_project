import Link from "next/link";

export default function GlobalNotFound() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-white px-5 py-16 text-[#18181B]">
      <div className="w-full max-w-xl rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-8 text-center sm:p-12">
        <span className="inline-block rounded-md bg-[#FBBF24] px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-black">
          Error 404
        </span>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
          Page not found
        </h1>

        <p className="mt-3 text-sm leading-7 text-[#71717A] sm:text-base">
          Sorry, the page you are looking for does not exist or may have been
          moved. You can return to the homepage or explore our catalog.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-[#FBBF24] px-6 py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            Go to Homepage
          </Link>

          <Link
            href="/products"
            className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            Browse Products →
          </Link>
        </div>
      </div>
    </main>
  );
}
