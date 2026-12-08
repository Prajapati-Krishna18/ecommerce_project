"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type {
  RatingSummaryDTO,
  ReviewDTO,
  ReviewEligibilityDTO,
} from "@/lib/reviews-types";
import { reviewSchema, type ReviewFormInput } from "@/lib/validation";

type SortOption = "recent" | "highest" | "lowest";

type ProductReviewsProps = {
  productId: string;
  productName: string;
  initialReviews: ReviewDTO[];
  initialSummary: RatingSummaryDTO;
  initialEligibility: ReviewEligibilityDTO;
  onSummaryChange?: (summary: RatingSummaryDTO) => void;
};

export default function ProductReviews({
  productId,
  productName,
  initialReviews,
  initialSummary,
  initialEligibility,
  onSummaryChange,
}: ProductReviewsProps) {
  const [reviewsList, setReviewsList] = useState<ReviewDTO[]>(initialReviews);
  const [summary, setSummary] = useState<RatingSummaryDTO>(initialSummary);
  const [eligibility, setEligibility] =
    useState<ReviewEligibilityDTO>(initialEligibility);
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [hoverRating, setHoverRating] = useState(0);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [errorBanner, setErrorBanner] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ReviewFormInput>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 5,
      title: "",
      comment: "",
    },
  });

  const rating = useWatch({ control, name: "rating" });

  const applySummaryUpdate = (nextSummary: RatingSummaryDTO) => {
    setSummary(nextSummary);
    onSummaryChange?.(nextSummary);
  };

  const refreshReviews = async (nextSort: SortOption = sortBy) => {
    setIsLoadingReviews(true);
    setErrorBanner("");

    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productId)}/reviews?sort=${nextSort}`,
        { cache: "no-store" }
      );
      const payload = (await res.json().catch(() => null)) as {
        reviews?: ReviewDTO[];
        ratingSummary?: RatingSummaryDTO;
        eligibility?: ReviewEligibilityDTO;
        error?: string;
      } | null;

      if (!res.ok || !payload) {
        throw new Error(payload?.error ?? "Unable to load product reviews.");
      }

      if (payload.reviews) setReviewsList(payload.reviews);
      if (payload.ratingSummary) applySummaryUpdate(payload.ratingSummary);
      if (payload.eligibility) setEligibility(payload.eligibility);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Unable to load product reviews."
      );
    } finally {
      setIsLoadingReviews(false);
    }
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSortBy(nextSort);
    void refreshReviews(nextSort);
  };

  const openCreateForm = () => {
    setEditingReviewId(null);
    setHoverRating(0);
    reset({ rating: 5, title: "", comment: "" });
    setErrorBanner("");
    setShowForm(true);
  };

  const openEditForm = (review: ReviewDTO) => {
    setEditingReviewId(review.id);
    setHoverRating(0);
    reset({
      rating: review.rating,
      title: review.title,
      comment: review.comment,
    });
    setErrorBanner("");
    setShowForm(true);
  };

  const onSubmit = async (values: ReviewFormInput) => {
    setErrorBanner("");
    setFeedback("");

    try {
      const endpoint = editingReviewId
        ? `/api/reviews/${encodeURIComponent(editingReviewId)}`
        : `/api/products/${encodeURIComponent(productId)}/reviews`;
      const method = editingReviewId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: values.rating,
          title: values.title.trim(),
          comment: values.comment.trim(),
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        review?: ReviewDTO;
        ratingSummary?: RatingSummaryDTO;
        error?: string;
        fieldErrors?: Partial<Record<keyof ReviewFormInput, string>>;
      } | null;

      if (!res.ok || !payload?.review) {
        if (payload?.fieldErrors) {
          for (const [key, msg] of Object.entries(payload.fieldErrors)) {
            if (msg) {
              setError(key as keyof ReviewFormInput, {
                type: "server",
                message: msg,
              });
            }
          }
        }
        setErrorBanner(
          payload?.error ?? "Unable to save your review right now."
        );
        return;
      }

      setShowForm(false);
      setEditingReviewId(null);
      reset({ rating: 5, title: "", comment: "" });
      setFeedback(
        editingReviewId
          ? `Your review for ${productName} has been updated.`
          : `Thank you! Your verified review for ${productName} is now published.`
      );

      if (payload.ratingSummary) {
        applySummaryUpdate(payload.ratingSummary);
      }
      await refreshReviews(sortBy);
    } catch {
      setErrorBanner("Network error while saving your review.");
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (deletingId) return;
    setDeletingId(reviewId);
    setErrorBanner("");
    setFeedback("");

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: "DELETE",
      });
      const payload = (await res.json().catch(() => null)) as {
        ratingSummary?: RatingSummaryDTO;
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorBanner(
          payload?.error ?? "Unable to delete your review right now."
        );
        return;
      }

      setConfirmDeleteId(null);
      if (editingReviewId === reviewId) {
        setShowForm(false);
        setEditingReviewId(null);
      }
      setFeedback("Your review has been deleted.");
      if (payload?.ratingSummary) {
        applySummaryUpdate(payload.ratingSummary);
      }
      await refreshReviews(sortBy);
    } catch {
      setErrorBanner("Network error while deleting review.");
    } finally {
      setDeletingId(null);
    }
  };

  const activeStarPreview = hoverRating || rating;

  return (
    <section
      id="reviews"
      className="mt-16 border-t border-[#E4E4E7] pt-12"
      aria-labelledby="reviews-heading"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Verified Customer Feedback
          </p>
          <h2
            id="reviews-heading"
            className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl"
          >
            Reviews &amp; Ratings ({summary.totalReviews})
          </h2>
          <p className="mt-1 text-xs text-[#71717A]">
            Ratings and reviews reflect verified customer orders from NOVA Store.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!eligibility.isAuthenticated ? (
            <Link
              href={`/login?callbackUrl=${encodeURIComponent(`/products/${productId}#reviews`)}`}
              className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
            >
              Sign In to Write a Review
            </Link>
          ) : eligibility.hasAlreadyReviewed && eligibility.ownReview ? (
            <button
              type="button"
              onClick={() => openEditForm(eligibility.ownReview!)}
              className="rounded-lg border border-[#FBBF24] bg-amber-50 px-5 py-2.5 text-sm font-semibold text-[#18181B] transition hover:bg-amber-100"
            >
              Edit Your Review
            </button>
          ) : eligibility.canWriteReview ? (
            <button
              type="button"
              onClick={() => {
                if (showForm) {
                  setShowForm(false);
                } else {
                  openCreateForm();
                }
              }}
              className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
            >
              {showForm ? "Cancel Review" : "Write a Review"}
            </button>
          ) : (
            <span className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-2 text-xs font-medium text-[#71717A]">
              Delivered purchase required to review
            </span>
          )}
        </div>
      </div>

      {eligibility.isAuthenticated &&
        !eligibility.canWriteReview &&
        !eligibility.hasAlreadyReviewed && (
          <div className="mt-4 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3 text-xs text-[#71717A]">
            {eligibility.reason}{" "}
            <Link
              href="/orders"
              className="font-semibold text-[#18181B] underline underline-offset-4 hover:text-amber-600"
            >
              View your orders →
            </Link>
          </div>
        )}

      {eligibility.hasAlreadyReviewed &&
        eligibility.ownReview &&
        !reviewsList.some((r) => r.id === eligibility.ownReview?.id) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-[#18181B]">
            <span>{eligibility.reason}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openEditForm(eligibility.ownReview!)}
                className="font-semibold underline underline-offset-4"
              >
                Edit Review
              </button>
              <button
                type="button"
                onClick={() => handleDeleteReview(eligibility.ownReview!.id)}
                className="font-semibold text-red-600 underline underline-offset-4"
              >
                Delete Review
              </button>
            </div>
          </div>
        )}

      {feedback && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback("")}
            aria-label="Dismiss review notice"
            className="text-lg leading-none text-[#71717A] hover:text-[#18181B]"
          >
            ×
          </button>
        </div>
      )}

      {errorBanner && (
        <div
          role="alert"
          className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner("")}
            aria-label="Dismiss error notice"
            className="text-lg leading-none text-red-500 hover:text-red-700"
          >
            ×
          </button>
        </div>
      )}

      {/* Rating Summary + Distribution + Reviews Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Left: Average Rating & Distribution */}
        <aside className="h-fit rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
          <div className="flex items-baseline gap-3">
            <span className="text-4xl font-bold text-[#18181B]">
              {summary.averageRating.toFixed(1)}
            </span>
            <div>
              <div
                className="flex items-center gap-0.5 text-base"
                aria-label={`Rated ${summary.averageRating.toFixed(1)} out of 5`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <span
                    key={star}
                    className={
                      star <= Math.round(summary.averageRating)
                        ? "text-[#FBBF24]"
                        : "text-[#E4E4E7]"
                    }
                  >
                    ★
                  </span>
                ))}
              </div>
              <p className="mt-1 text-xs text-[#71717A]">
                Based on {summary.totalReviews}{" "}
                {summary.totalReviews === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>

          {/* 5 to 1 Star Distribution */}
          <div className="mt-6 space-y-3 border-t border-[#E4E4E7] pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
              Rating Distribution
            </h3>

            {summary.distribution.map((row) => (
              <div key={row.star} className="flex items-center gap-3 text-xs">
                <span className="w-10 shrink-0 font-medium text-[#18181B]">
                  {row.star} ★
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-[#E4E4E7] bg-white">
                  <div
                    className="h-full rounded-full bg-[#FBBF24] transition-all"
                    style={{ width: `${row.percentage}%` }}
                  />
                </div>
                <span className="w-16 shrink-0 text-right text-[#71717A]">
                  {row.count} ({row.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </aside>

        {/* Right: Review Form, Sorting, and Review Cards */}
        <div className="min-w-0 space-y-6">
          {showForm && (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6"
            >
              <h3 className="text-lg font-bold text-[#18181B]">
                {editingReviewId
                  ? "Edit Your Customer Review"
                  : "Write a Customer Review"}
              </h3>
              <p className="mt-1 text-xs text-[#71717A]">
                Share your experience with {productName}. Verified purchase
                badges are applied automatically.
              </p>

              {/* Star Rating Picker */}
              <div className="mt-5">
                <span
                  id="review-rating-label"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Your Rating <span className="text-red-600">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="review-rating-label"
                  aria-describedby={
                    errors.rating ? "review-rating-error" : undefined
                  }
                  className="mt-2 flex items-center gap-1.5"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      onClick={() =>
                        setValue("rating", star, { shouldValidate: true })
                      }
                      onMouseEnter={() => setHoverRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className={`rounded-md border px-2.5 py-1.5 text-lg leading-none transition ${
                        star <= activeStarPreview
                          ? "border-[#FBBF24] bg-white text-[#FBBF24]"
                          : "border-[#E4E4E7] bg-white text-[#E4E4E7]"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-medium text-[#71717A]">
                    {rating} of 5 stars
                  </span>
                </div>
                {errors.rating && (
                  <p
                    id="review-rating-error"
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {errors.rating.message}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label
                  htmlFor="review-title"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Review Title <span className="text-red-600">*</span>
                </label>
                <input
                  id="review-title"
                  type="text"
                  maxLength={120}
                  placeholder="Summarize your experience"
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={
                    errors.title ? "review-title-error" : undefined
                  }
                  {...register("title")}
                  className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none placeholder:text-[#71717A] ${
                    errors.title
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.title && (
                  <p
                    id="review-title-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div className="mt-4">
                <label
                  htmlFor="review-comment"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Review Description <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  maxLength={2000}
                  placeholder="Share details on build quality, fit, or everyday performance"
                  aria-invalid={Boolean(errors.comment)}
                  aria-describedby={
                    errors.comment ? "review-comment-error" : undefined
                  }
                  {...register("comment")}
                  className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none placeholder:text-[#71717A] ${
                    errors.comment
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.comment && (
                  <p
                    id="review-comment-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.comment.message}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-[#FBBF24] px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Saving..."
                    : editingReviewId
                      ? "Update Review"
                      : "Submit Review"}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setShowForm(false);
                    setEditingReviewId(null);
                    reset();
                  }}
                  className="rounded-lg border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-medium text-[#18181B] transition hover:border-[#FBBF24] disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Sort Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3">
            <p className="text-sm font-medium text-[#71717A]">
              Showing {reviewsList.length}{" "}
              {reviewsList.length === 1 ? "review" : "reviews"}
            </p>

            <div className="flex items-center gap-2">
              <label
                htmlFor="review-sort"
                className="text-xs font-semibold text-[#71717A]"
              >
                Sort by:
              </label>
              <select
                id="review-sort"
                value={sortBy}
                onChange={(e) =>
                  handleSortChange(e.target.value as SortOption)
                }
                className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
              >
                <option value="recent">Most recent</option>
                <option value="highest">Highest rated</option>
                <option value="lowest">Lowest rated</option>
              </select>
            </div>
          </div>

          {/* Review Cards */}
          {isLoadingReviews ? (
            <div className="space-y-4">
              {[1, 2].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-xl border border-[#E4E4E7] bg-[#F8F8F8]"
                />
              ))}
            </div>
          ) : reviewsList.length === 0 ? (
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-8 text-center">
              <p className="text-base font-semibold text-[#18181B]">
                No reviews yet
              </p>
              <p className="mt-1 text-sm text-[#71717A]">
                Verified buyers who receive {productName} can share the first
                review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviewsList.map((review) => (
                <article
                  key={review.id}
                  className="rounded-xl border border-[#E4E4E7] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-1 text-sm"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span
                          key={star}
                          className={
                            star <= review.rating
                              ? "text-[#FBBF24]"
                              : "text-[#E4E4E7]"
                          }
                        >
                          ★
                        </span>
                      ))}
                      <span className="ml-1.5 text-xs font-semibold text-[#18181B]">
                        {review.rating.toFixed(1)}
                      </span>
                    </div>

                    <span className="text-xs text-[#71717A]">{review.date}</span>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-[#18181B]">
                    {review.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#71717A]">
                    {review.comment}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#71717A]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#18181B]">
                        {review.author}
                      </span>
                      {review.verifiedPurchase && (
                        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                          Verified Purchase
                        </span>
                      )}
                    </div>

                    {review.isOwner && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditForm(review)}
                          className="font-semibold text-[#18181B] underline underline-offset-4 hover:text-amber-600"
                        >
                          Edit
                        </button>
                        {confirmDeleteId === review.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={deletingId === review.id}
                              onClick={() => handleDeleteReview(review.id)}
                              className="font-semibold text-red-600 underline underline-offset-4 disabled:opacity-50"
                            >
                              {deletingId === review.id
                                ? "Deleting..."
                                : "Confirm Delete"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[#71717A] hover:text-[#18181B]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(review.id)}
                            className="font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
