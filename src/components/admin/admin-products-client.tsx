"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { categoriesData } from "@/lib/data/categories";
import { LOW_STOCK_THRESHOLD } from "@/lib/product-constants";
import type {
  AdminProductStats,
  PaginatedProductsResult,
  ProductDTO,
} from "@/lib/products-service";
import SafeProductImage from "@/components/store/safe-product-image";

type AdminProductsClientProps = {
  initialData: PaginatedProductsResult;
  initialStats: AdminProductStats;
};

const LIMIT = 8;

export default function AdminProductsClient({
  initialData,
  initialStats,
}: AdminProductsClientProps) {
  const [data, setData] = useState<PaginatedProductsResult>(initialData);
  const [stats, setStats] = useState<AdminProductStats>(initialStats);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusBanner, setStatusBanner] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState<ProductDTO | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();

    async function fetchAdminProducts() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const params = new URLSearchParams();
        params.set("includeInactive", "true");
        params.set("limit", String(LIMIT));
        params.set("page", String(page));
        params.set("sort", sort);
        if (search.trim()) params.set("search", search.trim());
        if (category) params.set("category", category);
        if (availability) params.set("availability", availability);

        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        const payload = (await res.json().catch(() => null)) as
          | (PaginatedProductsResult & { error?: string })
          | null;

        if (!res.ok || !payload) {
          throw new Error(payload?.error ?? "Unable to load products.");
        }

        setData(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load products."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchAdminProducts();
    return () => controller.abort();
  }, [search, category, availability, sort, page, refreshTick]);

  useEffect(() => {
    if (!deleteTarget) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeleting) {
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteTarget, isDeleting]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setErrorMessage("");

    try {
      const res = await fetch(`/api/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!res.ok) {
        throw new Error(payload.error ?? "Failed to delete product.");
      }

      setStatusBanner(`"${deleteTarget.name}" was deleted successfully.`);

      setStats((prev) => ({
        totalProducts: Math.max(0, prev.totalProducts - 1),
        activeProducts: deleteTarget.isActive
          ? Math.max(0, prev.activeProducts - 1)
          : prev.activeProducts,
        lowStockProducts:
          deleteTarget.stock > 0 && deleteTarget.stock <= LOW_STOCK_THRESHOLD
            ? Math.max(0, prev.lowStockProducts - 1)
            : prev.lowStockProducts,
        outOfStockProducts:
          deleteTarget.stock === 0
            ? Math.max(0, prev.outOfStockProducts - 1)
            : prev.outOfStockProducts,
      }));

      setDeleteTarget(null);
      setRefreshTick((tick) => tick + 1);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to delete product."
      );
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setCategory("");
    setAvailability("");
    setSort("newest");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Catalog Administration
          </p>
          <h1 className="mt-1.5 text-2xl font-bold text-[#18181B] sm:text-3xl">
            Manage Products<span className="text-[#FBBF24]">.</span>
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            {stats.totalProducts} total · {stats.lowStockProducts} low stock ·{" "}
            {stats.outOfStockProducts} out of stock
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="rounded-lg bg-[#FBBF24] px-5 py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          + Add Product
        </Link>
      </div>

      {/* Status & Error Banners */}
      {statusBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm font-medium text-[#18181B]"
        >
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner("")}
            aria-label="Dismiss notification"
            className="text-lg leading-none text-[#71717A] hover:text-[#18181B]"
          >
            ×
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <section className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, brand, description..."
            aria-label="Search admin products"
            className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none placeholder:text-[#71717A] focus:border-[#FBBF24]"
          />

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
          >
            <option value="">All categories</option>
            {categoriesData.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by availability"
            className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
          >
            <option value="">All availability</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">
              Low Stock (1–{LOW_STOCK_THRESHOLD})
            </option>
            <option value="out_of_stock">Out of Stock</option>
            <option value="active">Active on Store</option>
            <option value="inactive">Hidden / Inactive</option>
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort products"
            className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
          >
            <option value="newest">Newest first</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
            <option value="stock_asc">Stock: Low to High</option>
          </select>
        </div>
      </section>

      {/* Products Table / Loading / Empty */}
      <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
        {isLoading ? (
          <div className="space-y-3 p-6" aria-label="Loading products table">
            {[1, 2, 3, 4, 5].map((row) => (
              <div
                key={row}
                className="h-16 animate-pulse rounded-xl bg-[#F8F8F8]"
              />
            ))}
          </div>
        ) : data.products.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-bold text-[#18181B]">
              No matching products found
            </h2>
            <p className="mt-2 text-sm text-[#71717A]">
              Try adjusting your search filters or add a new product to the
              catalog.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] hover:border-[#FBBF24]"
              >
                Reset Filters
              </button>
              <Link
                href="/admin/products/new"
                className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black hover:bg-amber-300"
              >
                + Add Product
              </Link>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#F8F8F8] text-xs font-bold uppercase tracking-wider text-[#71717A]">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Stock</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {data.products.map((product) => {
                  const isOut = product.stock === 0;
                  const isLow =
                    product.stock > 0 && product.stock <= LOW_STOCK_THRESHOLD;
                  const createdLabel = product.createdAt
                    ? new Date(product.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "—";

                  return (
                    <tr
                      key={product.id}
                      className="transition hover:bg-[#F8F8F8]/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3.5">
                          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F8F8F8]">
                            <SafeProductImage
                              src={product.images[0]}
                              alt={product.name}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#18181B]">
                              {product.name}
                            </p>
                            <p className="mt-0.5 text-xs text-[#71717A]">
                              {product.sku} · {product.brand}
                              {product.featured && (
                                <span className="ml-2 rounded bg-[#FBBF24] px-1.5 py-0.5 text-[10px] font-bold text-black">
                                  Featured
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-medium text-[#18181B]">
                          {product.category}
                        </p>
                        <p className="text-xs text-[#71717A]">
                          {product.subCategory}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-semibold text-[#18181B]">
                          ₹{product.price.toLocaleString("en-IN")}
                        </p>
                        {product.originalPrice > product.price && (
                          <p className="text-xs text-[#71717A] line-through">
                            ₹{product.originalPrice.toLocaleString("en-IN")}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isOut
                              ? "border border-red-200 bg-red-50 text-red-700"
                              : isLow
                                ? "border border-[#FBBF24] bg-amber-50 text-amber-700"
                                : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {product.stock} in stock
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            product.isActive
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border border-[#E4E4E7] bg-[#F8F8F8] text-[#71717A]"
                          }`}
                        >
                          {product.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-xs text-[#71717A]">
                        {createdLabel}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <nav
          aria-label="Admin products pagination"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E4E4E7] bg-white px-5 py-3.5"
        >
          <p className="text-xs text-[#71717A]">
            Page {data.currentPage} of {data.totalPages} ({data.totalCount}{" "}
            matching products)
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={data.currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] disabled:opacity-40"
            >
              ← Previous
            </button>

            {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(
              (pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  className={`h-8 min-w-8 rounded-lg border px-2.5 text-xs font-semibold transition ${
                    pageNum === data.currentPage
                      ? "border-[#FBBF24] bg-[#FBBF24] text-black"
                      : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24]"
                  }`}
                >
                  {pageNum}
                </button>
              )
            )}

            <button
              type="button"
              disabled={data.currentPage >= data.totalPages}
              onClick={() =>
                setPage((p) => Math.min(data.totalPages, p + 1))
              }
              className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </nav>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/35 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-xl">
            <span className="inline-block rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-red-700">
              Confirm Deletion
            </span>

            <h2
              id="delete-dialog-title"
              className="mt-4 text-xl font-bold text-[#18181B]"
            >
              Delete &ldquo;{deleteTarget.name}&rdquo;?
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#71717A]">
              This will permanently remove product SKU{" "}
              <strong className="text-[#18181B]">{deleteTarget.sku}</strong> from
              MongoDB. This action cannot be undone.
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                autoFocus
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {isDeleting ? "Deleting..." : "Delete Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
