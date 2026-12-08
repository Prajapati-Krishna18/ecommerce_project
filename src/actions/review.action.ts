"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth-helpers";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  createCustomerReview,
  deleteCustomerReview,
  ReviewServiceError,
  updateCustomerReview,
} from "@/lib/reviews-service";
import type { RatingSummaryDTO, ReviewDTO } from "@/lib/reviews-types";
import {
  reviewSchema,
  zodFieldErrors,
  type ReviewFormInput,
} from "@/lib/validation";

export async function createReviewAction(
  productId: string,
  input: ReviewFormInput
): Promise<{
  ok: boolean;
  review?: ReviewDTO;
  ratingSummary?: RatingSummaryDTO;
  error?: string;
  fieldErrors?: Record<string, string>;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const rate = checkRateLimit({
    key: `review-create:${user.id}`,
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (!rate.allowed) {
    return {
      ok: false,
      error: `Too many review submissions. Please wait ${rate.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error:
        Object.values(fieldErrors)[0] ?? "Please check your review inputs.",
      fieldErrors,
    };
  }

  try {
    const result = await createCustomerReview(user.id, productId, parsed.data);

    revalidatePath(`/products/${productId}`);
    revalidatePath("/products");
    revalidatePath("/account/reviews");
    revalidatePath("/admin/reviews");

    return {
      ok: true,
      review: result.review,
      ratingSummary: result.ratingSummary,
    };
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return {
        ok: false,
        error: error.message,
        fieldErrors: error.fieldErrors,
      };
    }
    console.error("createReviewAction error:", error);
    return { ok: false, error: "Unable to submit review right now." };
  }
}

export async function updateReviewAction(
  reviewId: string,
  input: ReviewFormInput
): Promise<{
  ok: boolean;
  review?: ReviewDTO;
  ratingSummary?: RatingSummaryDTO;
  error?: string;
  fieldErrors?: Record<string, string>;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error:
        Object.values(fieldErrors)[0] ?? "Please check your review inputs.",
      fieldErrors,
    };
  }

  try {
    const result = await updateCustomerReview(user.id, reviewId, parsed.data);

    revalidatePath("/products");
    revalidatePath("/account/reviews");
    revalidatePath("/admin/reviews");

    return {
      ok: true,
      review: result.review,
      ratingSummary: result.ratingSummary,
    };
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return {
        ok: false,
        error: error.message,
        fieldErrors: error.fieldErrors,
      };
    }
    console.error("updateReviewAction error:", error);
    return { ok: false, error: "Unable to update review right now." };
  }
}

export async function deleteReviewAction(reviewId: string): Promise<{
  ok: boolean;
  ratingSummary?: RatingSummaryDTO;
  error?: string;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  try {
    const result = await deleteCustomerReview(
      user.id,
      reviewId,
      user.role === "ADMIN"
    );

    revalidatePath("/products");
    revalidatePath("/account/reviews");
    revalidatePath("/admin/reviews");

    return {
      ok: true,
      ratingSummary: result.ratingSummary,
    };
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return { ok: false, error: error.message };
    }
    console.error("deleteReviewAction error:", error);
    return { ok: false, error: "Unable to delete review right now." };
  }
}
