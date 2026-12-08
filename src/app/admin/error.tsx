"use client";

import ErrorState from "@/components/store/error-state";

export default function AdminError({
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
      eyebrow="Admin Dashboard Issue"
      title="Unable to load this admin section"
      description="We could not complete your admin request right now. Please try again or return to the admin overview."
      primaryLabel="Admin Overview"
      primaryHref="/admin"
      secondaryLabel="View Storefront"
      secondaryHref="/"
    />
  );
}
