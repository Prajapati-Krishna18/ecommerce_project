"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import SafeProductImage from "@/components/store/safe-product-image";
import type { AdminReviewDTO } from "@/lib/reviews-types";

type AdminReviewsResponse = {
  reviews: AdminReviewDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalReviews: number;
    visibleReviews: number;
    hiddenReviews: number;
    averageRating: number;
  };
  productOptions: Array<{ id: string; name: string }>;
};

export default function AdminReviewsClient({
  initialData,
}: {
  initialData: AdminReviewsResponse;
}) {
  const [data, setData] = useState<AdminReviewsResponse>(initialData);
  const [search, setSearch] = useState("");
  const [productId, setProductId] = useState("");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const [hideReasonTargetId, setHideReasonTargetId] = useState<string | null>(
    null
  );
  const [hideReason, setHideReason] = useState("");
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const isFirstRender = useRef(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (productId) params.set("productId", productId);
        if (ratingFilter !== "ALL") params.set("rating", ratingFilter);
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        params.set("page", String(page));
        params.set("limit", "12");

        const res = await fetch(`/api/admin/reviews?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const payload = (await res.json().catch(() => null)) as
          | (AdminReviewsResponse & { error?: string })
          | null;

        if (!res.ok || !payload) {
          throw new Error(
            payload?.error ?? "Unable to load reviews for moderation."
          );
        }

        setData(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load reviews for moderation."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, productId, ratingFilter, statusFilter, page, reloadTick]);

  const handleModerate = async (
    reviewId: string,
    action: "HIDE" | "RESTORE" | "DELETE",
    reason?: string
  ) => {
    if (pendingActionId) return;
    setPendingActionId(reviewId);
    setErrorMessage("");
    setActionMessage("");

    try {
      const res = await fetch(
        `/api/admin/reviews/${encodeURIComponent(reviewId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, reason }),
        }
      );

      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorMessage(payload?.error ?? "Unable to update review status.");
        return;
      }

      setHideReasonTargetId(null);
      setHideReason("");
      setDeleteTargetId(null);
      setActionMessage(
        action === "HIDE"
          ? "Review hidden from public product ratings and listings."
          : action === "RESTORE"
            ? "Review restored and included in public product ratings."
            : "Review permanently deleted and product rating recalculated."
      );
      setReloadTick((prev) => prev + 1);
    } catch {
      setErrorMessage("Network error while moderating review.");
    } finally {
      setPendingActionId(null);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setProductId("");
    setRatingFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
          Trust &amp; Quality Control
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
          Review Moderation<span className="text-[#FBBF24]">.</span>
        </h1>
        <p className="mt-2 text-sm text-[#71717A]">
          Monitor verified customer reviews, hide inappropriate feedback,
          restore cleared reviews, or delete policy violations.
        </p>
      </section>

      {/* Moderation Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Total Reviews
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {data.stats.totalReviews}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Visible Reviews
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {data.stats.visibleReviews}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Hidden Reviews
          </p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            {data.stats.hiddenReviews}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Visible Avg Rating
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {data.stats.averageRating.toFixed(1)} ★
          </p>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="grid gap-3 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_200px_150px_170px_auto]">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search title, comment, reviewer, or product..."
          aria-label="Search reviews"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        />

        <select
          value={productId}
          onChange={(e) => {
            setProductId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by product"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        >
          <option value="">All Products</option>
          {data.productOptions.map((prod) => (
            <option key={prod.id} value={prod.id}>
              {prod.name}
            </option>
          ))}
        </select>

        <select
          value={ratingFilter}
          onChange={(e) => {
            setRatingFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by rating"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        >
          <option value="ALL">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by moderation status"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        >
          <option value="ALL">All Statuses</option>
          <option value="VISIBLE">Visible</option>
          <option value="HIDDEN">Hidden</option>
        </select>

        <button
          type="button"
          onClick={resetFilters}
          className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
        >
          Reset
        </button>
      </section>

      {actionMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
        >
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage("")}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setReloadTick((prev) => prev + 1)}
            className="text-xs font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Reviews Moderation List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]"
            />
          ))}
        </div>
      ) : data.reviews.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-[#18181B]">
            No reviews match the current filters
          </h2>
          <p className="mt-1.5 text-sm text-[#71717A]">
            Adjust your search or filter settings to view reviews.
          </p>
        </div>
      ) : (
        <section className="space-y-4">
          {data.reviews.map((review) => {
            const isBusy = pendingActionId === review.id;
            const createdDate = new Date(review.createdAt).toLocaleDateString(
              "en-IN",
              { day: "2-digit", month: "short", year: "numeric" }
            );

            return (
              <article
                key={review.id}
                className={`rounded-2xl border p-5 sm:p-6 ${
                  review.isHidden
                    ? "border-red-200 bg-red-50/30"
                    : "border-[#E4E4E7] bg-white"
                }`}
              >
                <div className="flex flex-col justify-between gap-4 border-b border-[#E4E4E7] pb-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    {review.product && (
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F8F8F8]">
                        <SafeProductImage
                          src={review.product.image}
                          alt={review.product.name}
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                    )}
                    <div>
                      {review.product ? (
                        <Link
                          href={`/products/${review.product.id}`}
                          className="text-sm font-bold text-[#18181B] hover:text-amber-600"
                        >
                          {review.product.name}
                        </Link>
                      ) : (
                        <span className="text-sm font-bold text-[#71717A]">
                          Deleted Product
                        </span>
                      )}
                      <p className="mt-0.5 text-xs text-[#71717A]">
                        By{" "}
                        <span className="font-semibold text-[#18181B]">
                          {review.author.name}
                        </span>{" "}
                        ({review.author.email}) · {createdDate}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-bold text-[#18181B]">
                      {review.rating} ★
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                        review.isHidden
                          ? "border border-red-200 bg-red-50 text-red-700"
                          : "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {review.moderationStatus}
                    </span>
                  </div>
                </div>

                <div className="mt-4">
                  <h3 className="text-base font-bold text-[#18181B]">
                    {review.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#71717A]">
                    {review.comment}
                  </p>

                  {review.moderationReason && (
                    <p className="mt-3 text-xs font-medium text-[#71717A]">
                      Moderation note: {review.moderationReason}
                      {review.moderatedByName
                        ? ` · Updated by ${review.moderatedByName}`
                        : ""}
                    </p>
                  )}
                </div>

                {/* Action Bar */}
                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#E4E4E7] pt-4">
                  {review.isHidden ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleModerate(review.id, "RESTORE")}
                      className="rounded-lg bg-[#FBBF24] px-4 py-2 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                    >
                      {isBusy ? "Updating..." : "Restore Review"}
                    </button>
                  ) : hideReasonTargetId === review.id ? (
                    <div className="flex w-full flex-wrap items-center gap-2">
                      <input
                        type="text"
                        aria-label="Moderation reason"
                        value={hideReason}
                        onChange={(e) => setHideReason(e.target.value)}
                        placeholder="Optional moderation reason (e.g. Spam or off-topic)"
                        className="flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleModerate(review.id, "HIDE", hideReason)
                        }
                        className="rounded-lg bg-[#FBBF24] px-4 py-1.5 text-xs font-bold text-black hover:bg-amber-300 disabled:opacity-50"
                      >
                        Confirm Hide
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setHideReasonTargetId(null);
                          setHideReason("");
                        }}
                        className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#71717A]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setHideReasonTargetId(review.id);
                        setHideReason("");
                      }}
                      className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50 disabled:opacity-50"
                    >
                      Hide Review
                    </button>
                  )}

                  {deleteTargetId === review.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleModerate(review.id, "DELETE")}
                        className="rounded-lg border border-red-300 bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
                      >
                        Confirm Permanent Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(null)}
                        className="text-xs font-semibold text-[#71717A] hover:text-[#18181B]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTargetId(review.id)}
                      className="rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      Delete Review
                    </button>
                  )}
                </div>
              </article>
            );
          })}

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-white px-5 py-3.5">
              <button
                type="button"
                disabled={data.currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] disabled:opacity-40"
              >
                ← Previous
              </button>
              <span className="text-xs text-[#71717A]">
                Page {data.currentPage} of {data.totalPages} ({data.totalCount}{" "}
                reviews)
              </span>
              <button
                type="button"
                disabled={data.currentPage >= data.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(data.totalPages, p + 1))
                }
                className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
