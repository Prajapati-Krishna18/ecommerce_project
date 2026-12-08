export type ReviewModerationStatus = "VISIBLE" | "HIDDEN";

export type ReviewDTO = {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  createdAt: string;
  updatedAt: string;
  verifiedPurchase: boolean;
  isOwner: boolean;
};

export type RatingDistributionItem = {
  star: 5 | 4 | 3 | 2 | 1;
  count: number;
  percentage: number;
};

export type RatingSummaryDTO = {
  averageRating: number;
  totalReviews: number;
  distribution: RatingDistributionItem[];
};

export type ReviewEligibilityDTO = {
  isAuthenticated: boolean;
  canWriteReview: boolean;
  hasPurchasedDelivered: boolean;
  hasAlreadyReviewed: boolean;
  reason: string;
  ownReview: ReviewDTO | null;
};

export type CustomerReviewDTO = {
  id: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  createdAt: string;
  updatedAt: string;
  verifiedPurchase: boolean;
  moderationStatus: ReviewModerationStatus;
  moderationReason: string;
  product: {
    id: string;
    name: string;
    slug: string;
    image: string;
    price: number;
    category: string;
    isActive: boolean;
  } | null;
};

export type AdminReviewDTO = {
  id: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  isHidden: boolean;
  moderationStatus: ReviewModerationStatus;
  moderationReason: string;
  moderatedAt: string;
  moderatedByName: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    image: string;
    category: string;
  } | null;
};
