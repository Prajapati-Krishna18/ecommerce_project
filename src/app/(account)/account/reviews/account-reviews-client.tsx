"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import SafeProductImage from "@/components/store/safe-product-image";
import type { CustomerReviewDTO } from "@/lib/reviews-types";
import { reviewSchema, type ReviewFormInput } from "@/lib/validation";

type AccountReviewsClientProps = {
  initialReviews: CustomerReviewDTO[];
};

export default function AccountReviewsClient({
  initialReviews,
}: AccountReviewsClientProps) {
  const [reviews, setReviews] = useState<CustomerReviewDTO[]>(initialReviews);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    setError,
    formState: { errors, isSubmitting: isSaving },
  } = useForm<ReviewFormInput>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      rating: 5,
      title: "",
      comment: "",
    },
  });

  const rating = useWatch({ control, name: "rating" });

  const startEdit = (review: CustomerReviewDTO) => {
    setEditingId(review.id);
    reset({
      rating: review.rating,
      title: review.title,
      comment: review.comment,
    });
    setErrorMessage("");
    setFeedback("");
  };

  const onSaveEdit = async (values: ReviewFormInput) => {
    if (!editingId) return;
    setErrorMessage("");

    try {
      const res = await fetch(
        `/api/reviews/${encodeURIComponent(editingId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating: values.rating,
            title: values.title.trim(),
            comment: values.comment.trim(),
          }),
        }
      );

      const payload = (await res.json().catch(() => null)) as {
        review?: {
          rating: number;
          title: string;
          comment: string;
          updatedAt: string;
        };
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
        setErrorMessage(payload?.error ?? "Unable to update review.");
        return;
      }

      setReviews((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                rating: payload.review!.rating,
                title: payload.review!.title,
                comment: payload.review!.comment,
                updatedAt: payload.review!.updatedAt,
              }
            : item
        )
      );
      setEditingId(null);
      setFeedback("Your review has been updated.");
    } catch {
      setErrorMessage("Network error while updating your review.");
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (deletingId) return;
    setDeletingId(reviewId);
    setErrorMessage("");
    setFeedback("");

    try {
      const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
        method: "DELETE",
      });
      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorMessage(payload?.error ?? "Unable to delete review.");
        return;
      }

      setReviews((prev) => prev.filter((item) => item.id !== reviewId));
      setConfirmDeleteId(null);
      if (editingId === reviewId) {
        setEditingId(null);
      }
      setFeedback("Your review was deleted.");
    } catch {
      setErrorMessage("Network error while deleting your review.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-6">
          <div>
            <Link
              href="/account"
              className="text-sm font-semibold text-[#71717A] transition hover:text-[#18181B]"
            >
              ← Back to Account
            </Link>

            <p className="mt-6 text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Customer Feedback
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#18181B] sm:text-4xl">
              My Product Reviews<span className="text-[#FBBF24]">.</span>
            </h1>
            <p className="mt-2 text-sm text-[#71717A]">
              View, edit, or delete reviews you have submitted for delivered
              NOVA Store orders.
            </p>
          </div>

          <Link
            href="/orders"
            className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            View My Orders →
          </Link>
        </div>

        {feedback && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback("")}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage("")}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {reviews.length === 0 ? (
          <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-10 text-center">
            <h2 className="text-xl font-bold text-[#18181B]">
              You have not written any reviews yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#71717A]">
              Once an order is delivered, visit any purchased product page to
              share your rating and feedback.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/orders"
                className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Check Delivered Orders →
              </Link>
              <Link
                href="/products"
                className="rounded-lg border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
              >
                Browse Products
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {reviews.map((review) => {
              const isEditing = editingId === review.id;

              return (
                <article
                  key={review.id}
                  className="rounded-2xl border border-[#E4E4E7] bg-white p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E4E7] pb-5">
                    {review.product ? (
                      <Link
                        href={`/products/${review.product.id}`}
                        className="group flex items-center gap-4"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F8F8F8]">
                          <SafeProductImage
                            src={review.product.image}
                            alt={review.product.name}
                            className="h-full w-full object-cover object-center"
                          />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                            {review.product.category}
                          </p>
                          <h2 className="mt-1 text-base font-bold text-[#18181B] transition group-hover:text-amber-600">
                            {review.product.name}
                          </h2>
                          <p className="mt-0.5 text-xs text-[#71717A]">
                            ₹{review.product.price.toLocaleString("en-IN")} ·
                            View Product →
                          </p>
                        </div>
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-[#71717A]">
                        Product unavailable
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {review.verifiedPurchase && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                          Verified Purchase
                        </span>
                      )}
                      {review.moderationStatus === "HIDDEN" && (
                        <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-semibold text-red-700">
                          Hidden by Moderator
                        </span>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <form
                      onSubmit={handleSubmit(onSaveEdit)}
                      noValidate
                      className="mt-5 space-y-4"
                    >
                      <div>
                        <span
                          id={`edit-rating-label-${review.id}`}
                          className="block text-xs font-semibold text-[#18181B]"
                        >
                          Rating
                        </span>
                        <div
                          role="radiogroup"
                          aria-labelledby={`edit-rating-label-${review.id}`}
                          className="mt-1.5 flex items-center gap-1.5"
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
                              aria-label={`Set rating to ${star}`}
                              className={`rounded border px-2.5 py-1 text-base ${
                                star <= rating
                                  ? "border-[#FBBF24] bg-amber-50 text-[#FBBF24]"
                                  : "border-[#E4E4E7] bg-white text-[#E4E4E7]"
                              }`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-review-title-${review.id}`}
                          className="block text-xs font-semibold text-[#18181B]"
                        >
                          Title
                        </label>
                        <input
                          id={`edit-review-title-${review.id}`}
                          type="text"
                          maxLength={120}
                          aria-invalid={Boolean(errors.title)}
                          aria-describedby={
                            errors.title
                              ? `edit-review-title-err-${review.id}`
                              : undefined
                          }
                          {...register("title")}
                          className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                            errors.title
                              ? "border-red-400 focus:border-red-500"
                              : "border-[#E4E4E7] focus:border-[#FBBF24]"
                          }`}
                        />
                        {errors.title && (
                          <p
                            id={`edit-review-title-err-${review.id}`}
                            role="alert"
                            className="mt-1 text-xs font-medium text-red-600"
                          >
                            {errors.title.message}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`edit-review-comment-${review.id}`}
                          className="block text-xs font-semibold text-[#18181B]"
                        >
                          Description
                        </label>
                        <textarea
                          id={`edit-review-comment-${review.id}`}
                          rows={3}
                          maxLength={2000}
                          aria-invalid={Boolean(errors.comment)}
                          aria-describedby={
                            errors.comment
                              ? `edit-review-comment-err-${review.id}`
                              : undefined
                          }
                          {...register("comment")}
                          className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                            errors.comment
                              ? "border-red-400 focus:border-red-500"
                              : "border-[#E4E4E7] focus:border-[#FBBF24]"
                          }`}
                        />
                        {errors.comment && (
                          <p
                            id={`edit-review-comment-err-${review.id}`}
                            role="alert"
                            className="mt-1 text-xs font-medium text-red-600"
                          >
                            {errors.comment.message}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="submit"
                          disabled={isSaving}
                          className="rounded-lg bg-[#FBBF24] px-5 py-2 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                        >
                          {isSaving ? "Saving..." : "Save Changes"}
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#71717A] hover:text-[#18181B] disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="mt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-sm">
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
                        <span className="text-xs text-[#71717A]">
                          Submitted on {review.date}
                        </span>
                      </div>

                      <h3 className="mt-3 text-base font-bold text-[#18181B]">
                        {review.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-6 text-[#71717A]">
                        {review.comment}
                      </p>

                      {review.moderationStatus === "HIDDEN" &&
                        review.moderationReason && (
                          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                            Moderation note: {review.moderationReason}
                          </p>
                        )}

                      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[#E4E4E7] pt-4 text-xs">
                        <button
                          type="button"
                          onClick={() => startEdit(review)}
                          className="font-semibold text-[#18181B] underline underline-offset-4 hover:text-amber-600"
                        >
                          Edit Review
                        </button>
                        {confirmDeleteId === review.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={deletingId === review.id}
                              onClick={() => handleDelete(review.id)}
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
                            Delete Review
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
