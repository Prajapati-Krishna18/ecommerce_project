"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  categoriesData,
  normalizeCategorySlug,
} from "@/lib/data/categories";
import type {
  PaginatedProductsResult,
  ProductDTO,
} from "@/lib/products-service";
import { useCartStore } from "@/lib/stores/cart.store";
import EmptyState from "@/components/store/empty-state";
import SafeProductImage from "@/components/store/safe-product-image";
import { ProductCardSkeleton } from "@/components/store/store-skeletons";
import WishlistToggleButton from "@/components/store/wishlist-toggle-button";

type ProductsListingClientProps = {
  initialData: PaginatedProductsResult;
  brands: string[];
};

export default function ProductsListingClient({
  initialData,
  brands,
}: ProductsListingClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const addItem = useCartStore((state) => state.addItem);

  const [data, setData] = useState<PaginatedProductsResult>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [message, setMessage] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const queryString = searchParams.toString();
  const initialQueryRef = useRef(queryString);
  const hasSkippedFirstFetch = useRef(false);

  // Active filter values from URL searchParams
  const search = searchParams.get("search") ?? "";
  const rawCategory = searchParams.get("category") ?? "";
  const category = rawCategory ? normalizeCategorySlug(rawCategory) : "";
  const subCategory = (searchParams.get("subCategory") ?? "").toLowerCase();
  const brand = searchParams.get("brand") ?? "";
  const minPriceParam = searchParams.get("minPrice") ?? "";
  const maxPriceParam = searchParams.get("maxPrice") ?? "";
  const ratingParam = searchParams.get("rating") ?? "";
  const availabilityParam = searchParams.get("availability") ?? "";
  const featuredParam = searchParams.get("featured") === "true";
  const sort = searchParams.get("sort") ?? "featured";

  // Fetch live products from /api/products whenever URL query params change
  useEffect(() => {
    if (!hasSkippedFirstFetch.current && queryString === initialQueryRef.current) {
      hasSkippedFirstFetch.current = true;
      return;
    }
    hasSkippedFirstFetch.current = true;

    const controller = new AbortController();

    async function loadProducts() {
      setIsLoading(true);
      setFetchError("");

      try {
        const apiUrl = queryString
          ? `/api/products?${queryString}`
          : "/api/products";
        const res = await fetch(apiUrl, { signal: controller.signal });
        const payload = (await res.json().catch(() => null)) as
          | (PaginatedProductsResult & { error?: string })
          | null;

        if (!res.ok || !payload) {
          throw new Error(
            payload?.error ?? "Unable to load products right now."
          );
        }

        setData(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setFetchError(
          err instanceof Error
            ? err.message
            : "Unable to load products right now."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadProducts();
    return () => controller.abort();
  }, [queryString, retryCount]);

  // Available subcategories based on selected category (or all subcategories)
  const availableSubCategories = (() => {
    if (category) {
      const match = categoriesData.find((c) => c.slug === category);
      return match ? match.subCategories : [];
    }
    const seen = new Map<string, { name: string; slug: string }>();
    for (const cat of categoriesData) {
      for (const sub of cat.subCategories) {
        if (!seen.has(sub.slug)) {
          seen.set(sub.slug, { name: sub.name, slug: sub.slug });
        }
      }
    }
    return Array.from(seen.values());
  })();

  const updateParams = (
    updates: Record<string, string | null>,
    resetPage = true
  ) => {
    const next = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }

    if (resetPage) {
      next.delete("page");
    }

    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  const clearAllFilters = () => {
    router.replace(pathname, { scroll: false });
  };

  const handleSidebarSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMobileFiltersOpen(false);
  };

  const handleAddToCart = (product: ProductDTO) => {
    if (product.stock < 1) return;

    const result = addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images[0] ?? "",
      variant:
        [product.colors[0], product.sizes[0]].filter(Boolean).join(" / ") ||
        "Standard",
      quantity: 1,
      stock: product.stock,
    });
    if (!result.ok) {
      setMessage(result.error ?? `Unable to add ${product.name} to cart.`);
      return;
    }
    setMessage(`${product.name} added to your cart.`);
  };

  const hasActiveFilters = Boolean(
    search ||
      category ||
      subCategory ||
      brand ||
      minPriceParam ||
      maxPriceParam ||
      ratingParam ||
      availabilityParam ||
      featuredParam ||
      sort !== "featured"
  );

  const handlePageChange = (nextPage: number) => {
    const safePage = Math.max(1, Math.min(data.totalPages, nextPage));
    updateParams(
      { page: safePage === 1 ? null : String(safePage) },
      false
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 bg-white px-4 py-8 text-[#18181B] sm:px-6 lg:px-8 lg:py-10">
      {/* Mobile Filters Toggle */}
      <div className="mb-5 flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
        >
          {mobileFiltersOpen ? "Hide Filters" : "Show Filters"}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-sm font-medium text-[#71717A] underline underline-offset-4 hover:text-[#18181B]"
          >
            Clear all filters
          </button>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Filters Sidebar */}
        <aside
          className={`${
            mobileFiltersOpen ? "block" : "hidden"
          } h-fit rounded-xl border border-[#E4E4E7] bg-white p-5 text-[#18181B] lg:sticky lg:top-24 lg:block`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#18181B]">Filters</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-amber-600 hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <form onSubmit={handleSidebarSubmit} className="mt-6 space-y-6">
            {/* Categories Radio */}
            <div>
              <h3 className="mb-3.5 text-sm font-bold text-[#18181B]">
                Categories
              </h3>

              <div className="space-y-2.5">
                <label className="flex cursor-pointer items-center gap-3 text-sm text-[#71717A] transition hover:text-[#18181B] has-[:checked]:font-semibold has-[:checked]:text-[#18181B]">
                  <input
                    type="radio"
                    name="category"
                    value=""
                    checked={category === ""}
                    onChange={() =>
                      updateParams({ category: null, subCategory: null })
                    }
                    className="h-4 w-4 accent-[#FBBF24]"
                  />
                  All products
                </label>

                {categoriesData.map((cat) => (
                  <label
                    key={cat.slug}
                    className="flex cursor-pointer items-center gap-3 text-sm text-[#71717A] transition hover:text-[#18181B] has-[:checked]:font-semibold has-[:checked]:text-[#18181B]"
                  >
                    <input
                      type="radio"
                      name="category"
                      value={cat.slug}
                      checked={category === cat.slug}
                      onChange={() =>
                        updateParams({ category: cat.slug, subCategory: null })
                      }
                      className="h-4 w-4 accent-[#FBBF24]"
                    />
                    {cat.name}
                  </label>
                ))}
              </div>
            </div>

            {/* Subcategory Filter */}
            <div className="border-t border-[#E4E4E7] pt-5">
              <label
                htmlFor="filter-subcategory"
                className="mb-3 block text-sm font-bold text-[#18181B]"
              >
                Subcategory
              </label>

              <select
                id="filter-subcategory"
                value={subCategory}
                onChange={(e) =>
                  updateParams({ subCategory: e.target.value || null })
                }
                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
              >
                <option value="">All subcategories</option>
                {availableSubCategories.map((sub) => (
                  <option key={sub.slug} value={sub.slug}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Brand Filter */}
            <div className="border-t border-[#E4E4E7] pt-5">
              <label
                htmlFor="filter-brand"
                className="mb-3 block text-sm font-bold text-[#18181B]"
              >
                Brand
              </label>

              <select
                id="filter-brand"
                value={brand}
                onChange={(e) => updateParams({ brand: e.target.value || null })}
                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
              >
                <option value="">All brands</option>
                {brands.map((brandName) => (
                  <option key={brandName} value={brandName}>
                    {brandName}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range Filter */}
            <div className="border-t border-[#E4E4E7] pt-5">
              <h3 className="mb-3 text-sm font-bold text-[#18181B]">
                Price range
              </h3>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  min="0"
                  aria-label="Minimum price"
                  value={minPriceParam}
                  onChange={(e) =>
                    updateParams({ minPrice: e.target.value || null })
                  }
                  placeholder="Min ₹"
                  className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#18181B] outline-none placeholder:text-[#71717A] focus:border-[#FBBF24]"
                />
                <input
                  type="number"
                  min="0"
                  aria-label="Maximum price"
                  value={maxPriceParam}
                  onChange={(e) =>
                    updateParams({ maxPrice: e.target.value || null })
                  }
                  placeholder="Max ₹"
                  className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#18181B] outline-none placeholder:text-[#71717A] focus:border-[#FBBF24]"
                />
              </div>
            </div>

            {/* Minimum Rating Filter */}
            <div className="border-t border-[#E4E4E7] pt-5">
              <label
                htmlFor="filter-rating"
                className="mb-3 block text-sm font-bold text-[#18181B]"
              >
                Minimum Rating
              </label>

              <select
                id="filter-rating"
                value={ratingParam}
                onChange={(e) =>
                  updateParams({ rating: e.target.value || null })
                }
                className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
              >
                <option value="">Any rating</option>
                <option value="4">4★ &amp; above</option>
                <option value="3">3★ &amp; above</option>
                <option value="2">2★ &amp; above</option>
              </select>
            </div>

            {/* Availability & Featured Toggles */}
            <div className="space-y-3 border-t border-[#E4E4E7] pt-5">
              <h3 className="text-sm font-bold text-[#18181B]">
                Availability &amp; Highlights
              </h3>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#18181B]">
                <input
                  type="checkbox"
                  checked={availabilityParam === "in_stock"}
                  onChange={(e) =>
                    updateParams({
                      availability: e.target.checked ? "in_stock" : null,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#FBBF24]"
                />
                In stock only
              </label>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#18181B]">
                <input
                  type="checkbox"
                  checked={featuredParam}
                  onChange={(e) =>
                    updateParams({
                      featured: e.target.checked ? "true" : null,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#FBBF24]"
                />
                Featured only
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-[#FBBF24] py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
            >
              Apply filters
            </button>

            <button
              type="button"
              onClick={clearAllFilters}
              className="block w-full text-center text-sm text-[#71717A] underline underline-offset-4 transition hover:text-[#18181B]"
            >
              Clear all filters
            </button>
          </form>
        </aside>

        {/* Main Products Area */}
        <div className="min-w-0">
          {/* Hero Section */}
          <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] px-6 py-10 sm:px-10 sm:py-14">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-600">
              The NOVA Collection
            </p>

            <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight text-[#18181B] sm:text-5xl lg:text-6xl">
              Find your next
              <span className="text-[#FBBF24]"> favourite.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-[#71717A] sm:text-base">
              Explore thoughtfully selected products across electronics,
              fashion, home &amp; living, and everyday accessories.
            </p>
          </section>

          {/* Search, Sort & Category Controls */}
          <section className="mt-10">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-2xl font-semibold text-[#18181B]">
                  Explore Products
                </h2>
                <p className="mt-2 text-sm text-[#71717A]">
                  Showing {data.products.length} of {data.totalCount}{" "}
                  {data.totalCount === 1 ? "product" : "products"}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="search"
                  value={search}
                  onChange={(e) =>
                    updateParams({ search: e.target.value || null })
                  }
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:border-[#FBBF24] sm:w-64"
                />

                <select
                  value={sort}
                  onChange={(e) =>
                    updateParams({
                      sort: e.target.value === "featured" ? null : e.target.value,
                    })
                  }
                  aria-label="Sort products"
                  className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition focus:border-[#FBBF24]"
                >
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="low">Price: Low to High</option>
                  <option value="high">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            </div>

            {/* Category Quick Pills */}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  updateParams({ category: null, subCategory: null })
                }
                className={`rounded-lg border px-5 py-2.5 text-sm transition ${
                  category === ""
                    ? "border-[#FBBF24] bg-[#FBBF24] font-semibold text-black"
                    : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                }`}
              >
                All
              </button>

              {categoriesData.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() =>
                    updateParams({ category: cat.slug, subCategory: null })
                  }
                  className={`rounded-lg border px-5 py-2.5 text-sm transition ${
                    category === cat.slug
                      ? "border-[#FBBF24] bg-[#FBBF24] font-semibold text-black"
                      : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </section>

          {/* Notification Message */}
          {message && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]">
              <span className="font-medium">{message}</span>
              <div className="flex items-center gap-4">
                <Link
                  href="/cart"
                  className="font-semibold text-amber-700 underline underline-offset-4 hover:text-[#18181B]"
                >
                  View Cart →
                </Link>
                <button
                  type="button"
                  onClick={() => setMessage("")}
                  aria-label="Close notification"
                  className="text-lg leading-none text-[#71717A] hover:text-[#18181B]"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {fetchError && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span>{fetchError}</span>
              <button
                type="button"
                onClick={() => setRetryCount((c) => c + 1)}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-100"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading Skeletons / Product Grid / Empty State */}
          {isLoading ? (
            <section className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <ProductCardSkeleton key={item} />
              ))}
            </section>
          ) : data.products.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                icon="search"
                title="No products found"
                description="Try adjusting your search query, category, brand, or price range to discover more items."
                actionLabel="Clear All Filters"
                onAction={clearAllFilters}
                secondaryLabel="Browse Categories"
                secondaryHref="/categories"
              />
            </div>
          ) : (
            <>
              <section className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {data.products.map((product) => (
                  <article
                    key={product.id}
                    className="group min-w-0 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
                  >
                    <div className="relative h-64 w-full overflow-hidden bg-[#F8F8F8]">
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
                        <span className="pointer-events-none absolute left-4 top-4 rounded-md bg-[#FBBF24] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-black">
                          Featured
                        </span>
                      )}

                      <WishlistToggleButton
                        product={product}
                        className="absolute right-3 top-3"
                      />

                      {product.stock === 0 && (
                        <span className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-[#E4E4E7] bg-white/95 px-3 py-1 text-[11px] font-semibold text-red-600">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    <div className="p-5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-600">
                        {product.category} • {product.brand}
                      </p>

                      <Link href={`/products/${product.id}`}>
                        <h3 className="mt-2 min-h-12 text-base font-medium leading-6 text-[#18181B] transition hover:text-amber-600">
                          {product.name}
                        </h3>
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

                      <button
                        type="button"
                        disabled={product.stock === 0}
                        onClick={() => handleAddToCart(product)}
                        className="mt-5 w-full rounded-lg bg-[#FBBF24] py-3 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:border disabled:border-[#E4E4E7] disabled:bg-[#F8F8F8] disabled:text-[#71717A]"
                      >
                        {product.stock > 0 ? "Add to Cart →" : "Out of Stock"}
                      </button>
                    </div>
                  </article>
                ))}
              </section>

              {/* Pagination */}
              {data.totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-10 flex flex-wrap items-center justify-center gap-2 border-t border-[#E4E4E7] pt-8"
                >
                  <button
                    type="button"
                    disabled={data.currentPage <= 1}
                    onClick={() => handlePageChange(data.currentPage - 1)}
                    className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ← Previous
                  </button>

                  {Array.from(
                    { length: data.totalPages },
                    (_, index) => index + 1
                  ).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => handlePageChange(pageNum)}
                      aria-current={
                        pageNum === data.currentPage ? "page" : undefined
                      }
                      className={`h-10 min-w-10 rounded-lg border px-3 text-sm font-semibold transition ${
                        pageNum === data.currentPage
                          ? "border-[#FBBF24] bg-[#FBBF24] text-black"
                          : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={data.currentPage >= data.totalPages}
                    onClick={() => handlePageChange(data.currentPage + 1)}
                    className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next →
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
