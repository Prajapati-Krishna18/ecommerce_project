import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import type {
  AdminReviewDTO,
  CustomerReviewDTO,
  RatingDistributionItem,
  RatingSummaryDTO,
  ReviewDTO,
  ReviewEligibilityDTO,
} from "@/lib/reviews-types";
import Order from "@/models/Order";
import Product from "@/models/Product";
import Review, { type IReview } from "@/models/Review";

export class ReviewServiceError extends Error {
  statusCode: number;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    statusCode = 400,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "ReviewServiceError";
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

export function validateReviewInput(input: {
  rating?: unknown;
  title?: unknown;
  comment?: unknown;
}): {
  valid: boolean;
  rating: number;
  title: string;
  comment: string;
  fieldErrors: Record<string, string>;
} {
  const numericRating = Number(input.rating);
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const comment = typeof input.comment === "string" ? input.comment.trim() : "";

  const fieldErrors: Record<string, string> = {};

  if (
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    fieldErrors.rating = "Rating must be a whole number from 1 to 5.";
  }

  if (!title || title.length < 3) {
    fieldErrors.title = "Review title must be at least 3 characters.";
  } else if (title.length > 120) {
    fieldErrors.title = "Review title cannot exceed 120 characters.";
  }

  if (!comment || comment.length < 10) {
    fieldErrors.comment = "Review description must be at least 10 characters.";
  } else if (comment.length > 2000) {
    fieldErrors.comment = "Review description cannot exceed 2000 characters.";
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    rating: numericRating,
    title,
    comment,
    fieldErrors,
  };
}

function formatReviewDate(value: Date | string | undefined): string {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

function serializePublicReview(
  doc: IReview & {
    _id: mongoose.Types.ObjectId;
    user: mongoose.Types.ObjectId | { _id?: mongoose.Types.ObjectId; name?: string };
  },
  viewerUserId?: string
): ReviewDTO {
  const userObj =
    doc.user && typeof doc.user === "object" && "name" in doc.user
      ? (doc.user as { _id?: mongoose.Types.ObjectId; name?: string })
      : null;

  const ownerId =
    userObj?._id?.toString() ??
    (doc.user instanceof mongoose.Types.ObjectId
      ? doc.user.toString()
      : String(doc.user));

  const authorName = userObj?.name?.trim() || "NOVA Customer";

  return {
    id: doc._id.toString(),
    productId: doc.product.toString(),
    author: authorName,
    rating: doc.rating,
    title: doc.title,
    comment: doc.comment,
    date: formatReviewDate(doc.createdAt),
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
    verifiedPurchase: Boolean(doc.isVerifiedPurchase),
    isOwner: Boolean(viewerUserId && ownerId === viewerUserId),
  };
}

async function resolveProductObjectId(
  idOrSlug: string
): Promise<mongoose.Types.ObjectId | null> {
  await connectDB();
  const trimmed = idOrSlug.trim();
  if (!trimmed) return null;

  if (mongoose.isValidObjectId(trimmed)) {
    const byId = await Product.findById(trimmed).select("_id").lean();
    if (byId) return byId._id;
  }

  const bySlug = await Product.findOne({ slug: trimmed.toLowerCase() })
    .select("_id")
    .lean();
  return bySlug?._id ?? null;
}

export async function verifyCustomerDeliveredPurchase(
  userId: string,
  productObjectId: mongoose.Types.ObjectId
): Promise<boolean> {
  if (!mongoose.isValidObjectId(userId)) {
    return false;
  }

  await connectDB();

  const deliveredOrder = await Order.findOne({
    user: new mongoose.Types.ObjectId(userId),
    orderStatus: "DELIVERED",
    "items.product": productObjectId,
  })
    .select("_id")
    .lean();

  return Boolean(deliveredOrder);
}

export async function getProductRatingSummary(
  productObjectId: mongoose.Types.ObjectId
): Promise<RatingSummaryDTO> {
  await connectDB();

  const agg = await Review.aggregate<{
    _id: number;
    count: number;
  }>([
    {
      $match: {
        product: productObjectId,
        isHidden: { $ne: true },
        moderationStatus: { $ne: "HIDDEN" },
      },
    },
    {
      $group: {
        _id: "$rating",
        count: { $sum: 1 },
      },
    },
  ]);

  const countsMap: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let totalReviews = 0;
  let weightedSum = 0;

  for (const row of agg) {
    const star = Math.min(5, Math.max(1, Math.round(row._id)));
    countsMap[star] = (countsMap[star] ?? 0) + row.count;
    totalReviews += row.count;
    weightedSum += star * row.count;
  }

  const averageRating =
    totalReviews > 0
      ? Math.round((weightedSum / totalReviews) * 10) / 10
      : 0;

  const stars: Array<5 | 4 | 3 | 2 | 1> = [5, 4, 3, 2, 1];
  const distribution: RatingDistributionItem[] = stars.map((star) => {
    const count = countsMap[star] ?? 0;
    const percentage =
      totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return { star, count, percentage };
  });

  return {
    averageRating,
    totalReviews,
    distribution,
  };
}

export async function recalculateProductRatingStats(
  productObjectId: mongoose.Types.ObjectId
): Promise<RatingSummaryDTO> {
  const summary = await getProductRatingSummary(productObjectId);

  await Product.findByIdAndUpdate(productObjectId, {
    $set: {
      rating: summary.averageRating,
      numReviews: summary.totalReviews,
    },
  });

  return summary;
}

export async function getProductReviewsWithSummary(
  productIdOrSlug: string,
  options?: {
    viewerUserId?: string;
    sort?: "recent" | "highest" | "lowest";
  }
): Promise<{
  productId: string;
  reviews: ReviewDTO[];
  ratingSummary: RatingSummaryDTO;
  eligibility: ReviewEligibilityDTO;
} | null> {
  const productObjectId = await resolveProductObjectId(productIdOrSlug);
  if (!productObjectId) {
    return null;
  }

  const sortOrder: Record<string, 1 | -1> =
    options?.sort === "highest"
      ? { rating: -1, createdAt: -1 }
      : options?.sort === "lowest"
        ? { rating: 1, createdAt: -1 }
        : { createdAt: -1 };

  const viewerUserId = options?.viewerUserId;

  const [rawReviews, ratingSummary, ownReviewDoc, hasDelivered] =
    await Promise.all([
      Review.find({
        product: productObjectId,
        isHidden: { $ne: true },
        moderationStatus: { $ne: "HIDDEN" },
      })
        .populate("user", "name")
        .sort(sortOrder)
        .lean(),
      getProductRatingSummary(productObjectId),
      viewerUserId && mongoose.isValidObjectId(viewerUserId)
        ? Review.findOne({
            product: productObjectId,
            user: new mongoose.Types.ObjectId(viewerUserId),
          })
            .populate("user", "name")
            .lean()
        : Promise.resolve(null),
      viewerUserId && mongoose.isValidObjectId(viewerUserId)
        ? verifyCustomerDeliveredPurchase(viewerUserId, productObjectId)
        : Promise.resolve(false),
    ]);

  const reviews: ReviewDTO[] = rawReviews.map((doc) =>
    serializePublicReview(
      doc as unknown as Parameters<typeof serializePublicReview>[0],
      viewerUserId
    )
  );

  let eligibility: ReviewEligibilityDTO;
  if (!viewerUserId) {
    eligibility = {
      isAuthenticated: false,
      canWriteReview: false,
      hasPurchasedDelivered: false,
      hasAlreadyReviewed: false,
      reason:
        "Sign in with an account that has received this product to write a verified review.",
      ownReview: null,
    };
  } else if (ownReviewDoc) {
    eligibility = {
      isAuthenticated: true,
      canWriteReview: false,
      hasPurchasedDelivered: hasDelivered,
      hasAlreadyReviewed: true,
      reason:
        ownReviewDoc.isHidden || ownReviewDoc.moderationStatus === "HIDDEN"
          ? "Your review is currently hidden by a moderator. You can update or delete it below."
          : "You have already submitted a review for this product. You can edit or delete it anytime.",
      ownReview: serializePublicReview(
        ownReviewDoc as unknown as Parameters<typeof serializePublicReview>[0],
        viewerUserId
      ),
    };
  } else if (!hasDelivered) {
    eligibility = {
      isAuthenticated: true,
      canWriteReview: false,
      hasPurchasedDelivered: false,
      hasAlreadyReviewed: false,
      reason:
        "Only customers with a delivered order containing this product can submit a review.",
      ownReview: null,
    };
  } else {
    eligibility = {
      isAuthenticated: true,
      canWriteReview: true,
      hasPurchasedDelivered: true,
      hasAlreadyReviewed: false,
      reason: "Eligible to submit a verified purchase review.",
      ownReview: null,
    };
  }

  return {
    productId: productObjectId.toString(),
    reviews,
    ratingSummary,
    eligibility,
  };
}

export async function createCustomerReview(
  userId: string,
  productIdOrSlug: string,
  input: {
    rating?: unknown;
    title?: unknown;
    comment?: unknown;
  }
): Promise<{
  review: ReviewDTO;
  ratingSummary: RatingSummaryDTO;
}> {
  const productObjectId = await resolveProductObjectId(productIdOrSlug);
  if (!productObjectId) {
    throw new ReviewServiceError("Product not found.", 404);
  }

  const productDoc = await Product.findById(productObjectId)
    .select("isActive")
    .lean();
  if (!productDoc || !productDoc.isActive) {
    throw new ReviewServiceError("Product is unavailable for reviews.", 404);
  }

  const validation = validateReviewInput(input);
  if (!validation.valid) {
    const firstMsg =
      Object.values(validation.fieldErrors)[0] ?? "Please check your review.";
    throw new ReviewServiceError(firstMsg, 400, validation.fieldErrors);
  }

  const hasDeliveredPurchase = await verifyCustomerDeliveredPurchase(
    userId,
    productObjectId
  );

  if (!hasDeliveredPurchase) {
    throw new ReviewServiceError(
      "Only customers with a delivered order containing this product can submit a review.",
      403
    );
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const existing = await Review.findOne({
    user: userObjectId,
    product: productObjectId,
  })
    .select("_id")
    .lean();

  if (existing) {
    throw new ReviewServiceError(
      "You have already reviewed this product. Edit your existing review instead.",
      409
    );
  }

  let createdId: mongoose.Types.ObjectId;
  try {
    const created = await Review.create({
      user: userObjectId,
      product: productObjectId,
      rating: validation.rating,
      title: validation.title,
      comment: validation.comment,
      isVerifiedPurchase: true,
      isHidden: false,
      moderationStatus: "VISIBLE",
    });
    createdId = created._id;
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      (err as { code?: number }).code === 11000
    ) {
      throw new ReviewServiceError(
        "You have already reviewed this product. Edit your existing review instead.",
        409
      );
    }
    throw err;
  }

  const [populatedDoc, ratingSummary] = await Promise.all([
    Review.findById(createdId).populate("user", "name").lean(),
    recalculateProductRatingStats(productObjectId),
  ]);

  if (!populatedDoc) {
    throw new ReviewServiceError("Failed to retrieve created review.", 500);
  }

  return {
    review: serializePublicReview(
      populatedDoc as unknown as Parameters<typeof serializePublicReview>[0],
      userId
    ),
    ratingSummary,
  };
}

export async function updateCustomerReview(
  userId: string,
  reviewId: string,
  input: {
    rating?: unknown;
    title?: unknown;
    comment?: unknown;
  }
): Promise<{
  review: ReviewDTO;
  ratingSummary: RatingSummaryDTO;
}> {
  if (!mongoose.isValidObjectId(reviewId)) {
    throw new ReviewServiceError("Invalid review ID.", 400);
  }

  await connectDB();

  const reviewDoc = await Review.findById(reviewId);
  if (!reviewDoc) {
    throw new ReviewServiceError("Review not found.", 404);
  }

  if (reviewDoc.user.toString() !== userId) {
    throw new ReviewServiceError(
      "You can only edit your own reviews.",
      403
    );
  }

  const validation = validateReviewInput(input);
  if (!validation.valid) {
    const firstMsg =
      Object.values(validation.fieldErrors)[0] ?? "Please check your review.";
    throw new ReviewServiceError(firstMsg, 400, validation.fieldErrors);
  }

  reviewDoc.rating = validation.rating;
  reviewDoc.title = validation.title;
  reviewDoc.comment = validation.comment;
  await reviewDoc.save();

  const [populatedDoc, ratingSummary] = await Promise.all([
    Review.findById(reviewDoc._id).populate("user", "name").lean(),
    recalculateProductRatingStats(reviewDoc.product),
  ]);

  if (!populatedDoc) {
    throw new ReviewServiceError("Failed to load updated review.", 500);
  }

  return {
    review: serializePublicReview(
      populatedDoc as unknown as Parameters<typeof serializePublicReview>[0],
      userId
    ),
    ratingSummary,
  };
}

export async function deleteCustomerReview(
  userId: string,
  reviewId: string,
  isAdmin = false
): Promise<{
  deletedReviewId: string;
  productId: string;
  ratingSummary: RatingSummaryDTO;
}> {
  if (!mongoose.isValidObjectId(reviewId)) {
    throw new ReviewServiceError("Invalid review ID.", 400);
  }

  await connectDB();

  const reviewDoc = await Review.findById(reviewId);
  if (!reviewDoc) {
    throw new ReviewServiceError("Review not found.", 404);
  }

  if (!isAdmin && reviewDoc.user.toString() !== userId) {
    throw new ReviewServiceError(
      "You can only delete your own reviews.",
      403
    );
  }

  const productObjectId = reviewDoc.product;
  await reviewDoc.deleteOne();

  const ratingSummary = await recalculateProductRatingStats(productObjectId);

  return {
    deletedReviewId: reviewId,
    productId: productObjectId.toString(),
    ratingSummary,
  };
}

export async function getCustomerReviews(
  userId: string
): Promise<CustomerReviewDTO[]> {
  if (!mongoose.isValidObjectId(userId)) {
    return [];
  }

  await connectDB();

  const docs = await Review.find({
    user: new mongoose.Types.ObjectId(userId),
  })
    .populate("product", "name slug images price category isActive")
    .sort({ createdAt: -1 })
    .lean();

  return docs.map((doc) => {
    const prod = doc.product as unknown as {
      _id?: mongoose.Types.ObjectId;
      name?: string;
      slug?: string;
      images?: string[];
      price?: number;
      category?: string;
      isActive?: boolean;
    } | null;

    const isHidden =
      Boolean(doc.isHidden) || doc.moderationStatus === "HIDDEN";

    return {
      id: doc._id.toString(),
      rating: doc.rating,
      title: doc.title,
      comment: doc.comment,
      date: formatReviewDate(doc.createdAt),
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
      verifiedPurchase: Boolean(doc.isVerifiedPurchase),
      moderationStatus: isHidden ? "HIDDEN" : "VISIBLE",
      moderationReason: doc.moderationReason ?? "",
      product:
        prod && prod._id
          ? {
              id: prod._id.toString(),
              name: prod.name ?? "Product",
              slug: prod.slug ?? prod._id.toString(),
              image: Array.isArray(prod.images) ? prod.images[0] ?? "" : "",
              price: Number(prod.price ?? 0),
              category: prod.category ?? "",
              isActive: prod.isActive !== false,
            }
          : null,
    };
  });
}

export async function getAdminReviews(options?: {
  search?: string;
  productId?: string;
  rating?: number;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{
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
}> {
  await connectDB();

  const filter: Record<string, unknown> = {};

  if (options?.productId && mongoose.isValidObjectId(options.productId)) {
    filter.product = new mongoose.Types.ObjectId(options.productId);
  }

  if (
    typeof options?.rating === "number" &&
    Number.isInteger(options.rating) &&
    options.rating >= 1 &&
    options.rating <= 5
  ) {
    filter.rating = options.rating;
  }

  const normalizedStatus = options?.status?.trim().toUpperCase();
  if (normalizedStatus === "VISIBLE") {
    filter.isHidden = { $ne: true };
    filter.moderationStatus = { $ne: "HIDDEN" };
  } else if (normalizedStatus === "HIDDEN") {
    filter.$or = [{ isHidden: true }, { moderationStatus: "HIDDEN" }];
  }

  const search = options?.search?.trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");

    const [matchingProducts, allUsers] = await Promise.all([
      Product.find({ name: regex }).select("_id").lean(),
      mongoose.connection
        .collection("users")
        .find({ $or: [{ name: regex }, { email: regex }] })
        .project({ _id: 1 })
        .toArray(),
    ]);

    const searchOr: Record<string, unknown>[] = [
      { title: regex },
      { comment: regex },
    ];
    if (matchingProducts.length > 0) {
      searchOr.push({
        product: { $in: matchingProducts.map((p) => p._id) },
      });
    }
    if (allUsers.length > 0) {
      searchOr.push({
        user: { $in: allUsers.map((u) => u._id) },
      });
    }

    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  const limit = Math.min(50, Math.max(1, Math.floor(options?.limit ?? 12)));
  const requestedPage = Math.max(1, Math.floor(options?.page ?? 1));

  const [totalCount, allSummaryDocs, productList] = await Promise.all([
    Review.countDocuments(filter),
    Review.find({})
      .select("rating isHidden moderationStatus")
      .lean(),
    Product.find({}).select("name").sort({ name: 1 }).lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const currentPage = Math.min(requestedPage, totalPages);

  const docs = await Review.find(filter)
    .populate("user", "name email")
    .populate("product", "name slug images category")
    .populate("moderatedBy", "name")
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * limit)
    .limit(limit)
    .lean();

  let visibleReviews = 0;
  let hiddenReviews = 0;
  let ratingSum = 0;

  for (const row of allSummaryDocs) {
    const hidden = Boolean(row.isHidden) || row.moderationStatus === "HIDDEN";
    if (hidden) {
      hiddenReviews += 1;
    } else {
      visibleReviews += 1;
      ratingSum += row.rating;
    }
  }

  const reviews: AdminReviewDTO[] = docs.map((doc) => {
    const authorDoc = doc.user as unknown as {
      _id?: mongoose.Types.ObjectId;
      name?: string;
      email?: string;
    } | null;
    const prodDoc = doc.product as unknown as {
      _id?: mongoose.Types.ObjectId;
      name?: string;
      slug?: string;
      images?: string[];
      category?: string;
    } | null;
    const modDoc = doc.moderatedBy as unknown as {
      name?: string;
    } | null;

    const isHidden =
      Boolean(doc.isHidden) || doc.moderationStatus === "HIDDEN";

    return {
      id: doc._id.toString(),
      rating: doc.rating,
      title: doc.title,
      comment: doc.comment,
      verifiedPurchase: Boolean(doc.isVerifiedPurchase),
      isHidden,
      moderationStatus: isHidden ? "HIDDEN" : "VISIBLE",
      moderationReason: doc.moderationReason ?? "",
      moderatedAt: doc.moderatedAt
        ? new Date(doc.moderatedAt).toISOString()
        : "",
      moderatedByName: modDoc?.name ?? "",
      createdAt: new Date(doc.createdAt).toISOString(),
      updatedAt: new Date(doc.updatedAt).toISOString(),
      author: {
        id: authorDoc?._id?.toString() ?? "",
        name: authorDoc?.name ?? "Customer",
        email: authorDoc?.email ?? "",
      },
      product:
        prodDoc && prodDoc._id
          ? {
              id: prodDoc._id.toString(),
              name: prodDoc.name ?? "Product",
              slug: prodDoc.slug ?? prodDoc._id.toString(),
              image: Array.isArray(prodDoc.images)
                ? prodDoc.images[0] ?? ""
                : "",
              category: prodDoc.category ?? "",
            }
          : null,
    };
  });

  return {
    reviews,
    totalCount,
    currentPage,
    totalPages,
    stats: {
      totalReviews: allSummaryDocs.length,
      visibleReviews,
      hiddenReviews,
      averageRating:
        visibleReviews > 0
          ? Math.round((ratingSum / visibleReviews) * 10) / 10
          : 0,
    },
    productOptions: productList.map((p) => ({
      id: p._id.toString(),
      name: p.name,
    })),
  };
}

export async function moderateAdminReview(
  adminUserId: string,
  reviewId: string,
  action: "HIDE" | "RESTORE" | "DELETE",
  reason?: string
): Promise<{
  action: "HIDE" | "RESTORE" | "DELETE";
  reviewId: string;
  productId: string;
  ratingSummary: RatingSummaryDTO;
}> {
  if (!mongoose.isValidObjectId(reviewId)) {
    throw new ReviewServiceError("Invalid review ID.", 400);
  }

  await connectDB();

  const reviewDoc = await Review.findById(reviewId);
  if (!reviewDoc) {
    throw new ReviewServiceError("Review not found.", 404);
  }

  const productObjectId = reviewDoc.product;

  if (action === "DELETE") {
    await reviewDoc.deleteOne();
    const ratingSummary =
      await recalculateProductRatingStats(productObjectId);
    return {
      action,
      reviewId,
      productId: productObjectId.toString(),
      ratingSummary,
    };
  }

  const cleanReason =
    typeof reason === "string" ? reason.trim().slice(0, 300) : "";

  if (action === "HIDE") {
    reviewDoc.isHidden = true;
    reviewDoc.moderationStatus = "HIDDEN";
    reviewDoc.moderationReason = cleanReason || "Hidden by moderator";
    reviewDoc.moderatedBy = new mongoose.Types.ObjectId(adminUserId);
    reviewDoc.moderatedAt = new Date();
    await reviewDoc.save();
  } else if (action === "RESTORE") {
    reviewDoc.isHidden = false;
    reviewDoc.moderationStatus = "VISIBLE";
    reviewDoc.moderationReason = cleanReason || "";
    reviewDoc.moderatedBy = new mongoose.Types.ObjectId(adminUserId);
    reviewDoc.moderatedAt = new Date();
    await reviewDoc.save();
  } else {
    throw new ReviewServiceError("Unsupported moderation action.", 400);
  }

  const ratingSummary = await recalculateProductRatingStats(productObjectId);

  return {
    action,
    reviewId,
    productId: productObjectId.toString(),
    ratingSummary,
  };
}
