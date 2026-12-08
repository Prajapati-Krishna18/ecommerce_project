"use client";

import ErrorState from "@/components/store/error-state";

export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      error={error}
      reset={reset}
      eyebrow="Storefront Issue"
      title="Unable to load storefront content"
      description="We ran into a temporary issue loading this storefront page. Please retry or continue shopping our catalog."
      primaryLabel="Continue Shopping →"
      primaryHref="/products"
      secondaryLabel="Go to Homepage"
      secondaryHref="/"
    />
  );
}
