"use client";

import ErrorState from "@/components/store/error-state";

export default function AuthError({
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
      eyebrow="Authentication Issue"
      title="Unable to load sign-in page"
      description="Something interrupted authentication. Please retry or return to the storefront."
      primaryLabel="Back to Sign In"
      primaryHref="/login"
      secondaryLabel="Go to Homepage"
      secondaryHref="/"
    />
  );
}
