"use client";

import ErrorState from "@/components/store/error-state";

export default function AccountError({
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
      eyebrow="Account Issue"
      title="Unable to load your account page"
      description="Something went wrong while loading your account information. Please try again or return to your account dashboard."
      primaryLabel="Return to Account"
      primaryHref="/account"
      secondaryLabel="Browse Store"
      secondaryHref="/products"
    />
  );
}
