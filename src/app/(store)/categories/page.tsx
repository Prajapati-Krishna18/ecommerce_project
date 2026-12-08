import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getCategoriesWithCountsFromDB } from "@/lib/products-service";
import { CategorySkeleton } from "@/components/store/store-skeletons";

export const metadata: Metadata = {
  title: "Shop by Category",
  description:
    "Explore NOVA Store departments across electronics, fashion, accessories, footwear, and home & living.",
  alternates: { canonical: "/categories" },
  openGraph: {
    title: "Shop by Category | NOVA Store",
    description:
      "Explore NOVA Store departments across electronics, fashion, accessories, and home & living.",
    url: "/categories",
  },
};

async function CategoriesContent() {
  await connection();
  const categories = await getCategoriesWithCountsFromDB();
  const totalProducts = categories.reduce(
    (sum, category) => sum + category.productCount,
    0
  );

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {/* Top Navigation */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-sm text-[#71717A]"
          >
            <Link href="/" className="transition hover:text-[#18181B]">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-[#18181B]">Categories</span>
          </nav>

          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            View All Products ({totalProducts}) →
          </Link>
        </div>

        {/* Hero Section */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] px-6 py-10 sm:px-10 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-600">
            Browse by Department
          </p>

          <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight text-[#18181B] sm:text-5xl">
            Shop curated
            <span className="text-[#FBBF24]"> categories.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#71717A] sm:text-base">
            Explore thoughtfully organized collections across electronics,
            fashion, home &amp; living, and everyday accessories.
          </p>
        </section>

        {/* Categories Grid */}
        <section className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
          {categories.map((category) => (
            <article
              key={category.slug}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
            >
              <Link
                href={`/categories/${category.slug}`}
                className="relative block h-64 w-full overflow-hidden bg-[#F8F8F8]"
              >
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover object-center transition duration-500 group-hover:scale-105"
                />

                <span className="absolute left-4 top-4 rounded-md bg-[#FBBF24] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-black">
                  {category.productCount}{" "}
                  {category.productCount === 1 ? "Product" : "Products"}
                </span>
              </Link>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <Link href={`/categories/${category.slug}`}>
                    <h2 className="text-2xl font-bold text-[#18181B] transition hover:text-amber-600">
                      {category.name}
                    </h2>
                  </Link>

                  <p className="mt-2 text-sm leading-6 text-[#71717A]">
                    {category.description}
                  </p>

                  {/* Subcategory Links */}
                  <div className="mt-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Subcategories
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {category.subCategories.map((sub) => (
                        <Link
                          key={sub.slug}
                          href={`/categories/${category.slug}/${sub.slug}`}
                          className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-3 py-1.5 text-xs font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#E4E4E7] pt-4">
                  <Link
                    href={`/categories/${category.slug}`}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#18181B] transition hover:text-amber-600"
                  >
                    Explore {category.name} →
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <CategoriesContent />
    </Suspense>
  );
}
