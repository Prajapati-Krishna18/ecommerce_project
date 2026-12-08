"use client";

import ErrorState from "@/components/store/error-state";

export default function GlobalError({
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
      eyebrow="Something Went Wrong"
      title="We hit an unexpected error"
      description="An unexpected issue occurred while loading this page. Please try again or return to the NOVA Store homepage."
      primaryLabel="Go to Homepage"
      primaryHref="/"
      secondaryLabel="Browse Products"
      secondaryHref="/products"
    />
  );
}
