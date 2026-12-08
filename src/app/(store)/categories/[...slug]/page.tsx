import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { categoriesData, getCategoryBySlug } from "@/lib/data/categories";
import { queryProductsFromDB } from "@/lib/products-service";
import EmptyState from "@/components/store/empty-state";
import SafeProductImage from "@/components/store/safe-product-image";
import { CategorySkeleton } from "@/components/store/store-skeletons";
import WishlistToggleButton from "@/components/store/wishlist-toggle-button";

type CategoryPageProps = {
  params: Promise<{ slug: string[] }>;
};

export function generateStaticParams() {
  return categoriesData.flatMap((category) => [
    { slug: [category.slug] },
    ...category.subCategories.map((sub) => ({
      slug: [category.slug, sub.slug],
    })),
  ]);
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [rawCategory, rawSubCategory] = slug;
  const category = getCategoryBySlug(rawCategory ?? "");

  if (!category) {
    return {
      title: "Category Not Found",
      robots: { index: false, follow: false },
    };
  }

  const subCategory = rawSubCategory
    ? category.subCategories.find(
        (sub) => sub.slug === rawSubCategory.toLowerCase()
      )
    : undefined;

  if (rawSubCategory && !subCategory) {
    return {
      title: "Category Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title = subCategory
    ? `${subCategory.name} — ${category.name}`
    : category.name;
  const canonicalPath = subCategory
    ? `/categories/${category.slug}/${subCategory.slug}`
    : `/categories/${category.slug}`;

  return {
    title,
    description: category.description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title: `${title} | NOVA Store`,
      description: category.description,
      url: canonicalPath,
    },
  };
}

async function CategoryContent({ params }: CategoryPageProps) {
  await connection();
  const { slug } = await params;
  const [rawCategory, rawSubCategory] = slug;

  const category = getCategoryBySlug(rawCategory ?? "");
  if (!category) {
    notFound();
  }

  const activeSubCategory = rawSubCategory
    ? category.subCategories.find(
      (sub) => sub.slug === rawSubCategory.toLowerCase()
    )
    : undefined;

  if (rawSubCategory && !activeSubCategory) {
    notFound();
  }

  const result = await queryProductsFromDB({
    category: category.slug,
    subCategory: activeSubCategory?.slug,
    limit: 50,
    sort: "featured",
  });

  const matchingProducts = result.products;

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {/* Top Navigation & Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-sm text-[#71717A]"
          >
            <Link href="/" className="transition hover:text-[#18181B]">
              Home
            </Link>
            <span>/</span>
            <Link
              href="/categories"
              className="transition hover:text-[#18181B]"
            >
              Categories
            </Link>
            <span>/</span>
            {activeSubCategory ? (
              <>
                <Link
                  href={`/categories/${category.slug}`}
                  className="transition hover:text-[#18181B]"
                >
                  {category.name}
                </Link>
                <span>/</span>
                <span className="font-medium text-[#18181B]">
                  {activeSubCategory.name}
                </span>
              </>
            ) : (
              <span className="font-medium text-[#18181B]">
                {category.name}
              </span>
            )}
          </nav>

          <Link
            href="/categories"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            ← Back to All Categories
          </Link>
        </div>

        {/* Category Banner */}
        <section className="grid overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] md:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col justify-center px-6 py-10 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-600">
              {activeSubCategory ? category.name : "NOVA Category"}
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-5xl">
              {activeSubCategory ? activeSubCategory.name : category.name}
              <span className="text-[#FBBF24]">.</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-[#71717A] sm:text-base">
              {activeSubCategory
                ? activeSubCategory.description
                : category.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="rounded-md bg-[#FBBF24] px-3 py-1.5 text-xs font-bold text-black">
                {matchingProducts.length}{" "}
                {matchingProducts.length === 1 ? "Product" : "Products"}
              </span>

              <Link
                href={`/products?category=${category.slug}${activeSubCategory
                  ? `&subCategory=${activeSubCategory.slug}`
                  : ""
                  }`}
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
              >
                Open in Products Filter →
              </Link>
            </div>
          </div>

          <div className="relative h-56 w-full overflow-hidden bg-zinc-100 md:h-auto">
            <Image
              src={category.image}
              alt={category.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 40vw"
              className="object-cover object-center"
            />
          </div>
        </section>

        {/* Subcategory Navigation */}
        <section className="mt-8">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/categories/${category.slug}`}
              className={`rounded-lg border px-4 py-2 text-sm transition ${!activeSubCategory
                ? "border-[#FBBF24] bg-[#FBBF24] font-semibold text-black"
                : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                }`}
            >
              All {category.name}
            </Link>

            {category.subCategories.map((sub) => (
              <Link
                key={sub.slug}
                href={`/categories/${category.slug}/${sub.slug}`}
                className={`rounded-lg border px-4 py-2 text-sm transition ${activeSubCategory?.slug === sub.slug
                  ? "border-[#FBBF24] bg-[#FBBF24] font-semibold text-black"
                  : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                  }`}
              >
                {sub.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Products Grid */}
        {matchingProducts.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon="category"
              title="No products in this subcategory yet"
              description={`Explore other items in ${category.name} or browse all categories across NOVA Store.`}
              actionLabel={`View All ${category.name}`}
              actionHref={`/categories/${category.slug}`}
              secondaryLabel="All Categories"
              secondaryHref="/categories"
            />
          </div>
        ) : (
          <section className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {matchingProducts.map((product) => {
              const discount =
                product.originalPrice > product.price
                  ? Math.round(
                    ((product.originalPrice - product.price) /
                      product.originalPrice) *
                    100
                  )
                  : 0;

              return (
                <article
                  key={product.id}
                  className="group min-w-0 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
                >
                  <div className="relative h-60 w-full overflow-hidden bg-[#F8F8F8]">
                    <Link
                      href={`/products/${product.id}`}
                      className="block h-full w-full"
                    >
                      <SafeProductImage
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                      />
                    </Link>

                    {product.featured && (
                      <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-[#FBBF24] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black">
                        Featured
                      </span>
                    )}

                    <WishlistToggleButton
                      product={product}
                      className="absolute right-3 top-3"
                    />

                    {discount > 0 && (
                      <span className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-[#E4E4E7] bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#18181B]">
                        -{discount}%
                      </span>
                    )}
                  </div>

                  <div className="p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-600">
                      {product.brand} • {product.subCategory}
                    </p>

                    <Link href={`/products/${product.id}`}>
                      <h2 className="mt-2 min-h-12 text-base font-medium leading-6 text-[#18181B] transition hover:text-amber-600">
                        {product.name}
                      </h2>
                    </Link>

                    <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-amber-600">
                          ★ {product.rating.toFixed(1)}
                        </span>
                        <span className="text-[#71717A]">
                          ({product.numReviews} reviews)
                        </span>
                      </div>
                      <span
                        className={
                          product.stock > 0
                            ? "font-medium text-emerald-700"
                            : "font-medium text-red-600"
                        }
                      >
                        {product.stock > 0 ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <span className="text-xl font-semibold text-[#18181B]">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>
                      {product.originalPrice > product.price && (
                        <span className="text-sm text-[#71717A] line-through">
                          ₹{product.originalPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/products/${product.id}`}
                      className="mt-5 block w-full rounded-lg bg-[#FBBF24] py-3 text-center text-sm font-semibold text-black transition hover:bg-amber-300"
                    >
                      View Details →
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}

export default function CategorySlugPage({ params }: CategoryPageProps) {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
