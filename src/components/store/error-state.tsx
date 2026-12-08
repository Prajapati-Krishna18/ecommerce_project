"use client";

import { useEffect } from "react";
import Link from "next/link";

type ErrorStateProps = {
  error: Error & { digest?: string };
  reset: () => void;
  eyebrow: string;
  title: string;
  description: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
};

export default function ErrorState({
  error,
  reset,
  eyebrow,
  title,
  description,
  primaryLabel,
  primaryHref,
  secondaryLabel,
  secondaryHref,
}: ErrorStateProps) {
  useEffect(() => {
    console.error("NOVA Store Error Boundary:", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center bg-white px-5 py-16 text-[#18181B]">
      <div className="w-full max-w-xl rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-8 text-center sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FBBF24] bg-amber-50 text-[#18181B]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-7 w-7"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
            />
          </svg>
        </div>

        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
          {eyebrow}
        </p>

        <h1 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
          {title}
        </h1>

        <p className="mt-3 text-sm leading-6 text-[#71717A] sm:text-base">
          {description}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-[#FBBF24] px-6 py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            Try Again
          </button>

          <Link
            href={primaryHref}
            className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            {primaryLabel}
          </Link>

          {secondaryLabel && secondaryHref && (
            <Link
              href={secondaryHref}
              className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#71717A] transition hover:border-[#FBBF24] hover:text-[#18181B]"
            >
              {secondaryLabel}
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
