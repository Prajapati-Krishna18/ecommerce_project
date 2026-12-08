import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import ProductDetailsClient from "./product-details-client";
import { getCurrentUser } from "@/lib/auth-helpers";
import {
  getProductByIdOrSlugFromDB,
  getRelatedProductsFromDB,
} from "@/lib/products-service";
import { getProductReviewsWithSummary } from "@/lib/reviews-service";
import { ProductDetailsSkeleton } from "@/components/store/store-skeletons";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductByIdOrSlugFromDB(id).catch(() => null);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    };
  }

  const description =
    product.shortDescription || product.description.slice(0, 155);

  return {
    title: product.name,
    description,
    alternates: {
      canonical: `/products/${product.id}`,
    },
    openGraph: {
      title: `${product.name} | NOVA Store`,
      description,
      url: `/products/${product.id}`,
      images: product.images[0] ? [{ url: product.images[0] }] : undefined,
    },
  };
}

async function ProductDetailsContent({ params }: ProductPageProps) {
  await connection();
  const { id } = await params;
  const product = await getProductByIdOrSlugFromDB(id);

  if (!product) {
    notFound();
  }

  const currentUser = await getCurrentUser().catch(() => null);

  const [relatedProducts, reviewData] = await Promise.all([
    getRelatedProductsFromDB(product, 4),
    getProductReviewsWithSummary(product.id, {
      viewerUserId: currentUser?.id,
      sort: "recent",
    }),
  ]);

  const fallbackSummary = {
    averageRating: product.rating,
    totalReviews: product.numReviews,
    distribution: ([5, 4, 3, 2, 1] as const).map((star) => ({
      star,
      count: 0,
      percentage: 0,
    })),
  };

  const fallbackEligibility = {
    isAuthenticated: Boolean(currentUser),
    canWriteReview: false,
    hasPurchasedDelivered: false,
    hasAlreadyReviewed: false,
    reason: currentUser
      ? "Only customers with a delivered order containing this product can submit a review."
      : "Sign in with an account that has received this product to write a verified review.",
    ownReview: null,
  };

  return (
    <ProductDetailsClient
      product={product}
      relatedProducts={relatedProducts}
      initialReviews={reviewData?.reviews ?? []}
      initialSummary={reviewData?.ratingSummary ?? fallbackSummary}
      initialEligibility={reviewData?.eligibility ?? fallbackEligibility}
    />
  );
}

export default function ProductDetailsPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailsSkeleton />}>
      <ProductDetailsContent params={params} />
    </Suspense>
  );
}
