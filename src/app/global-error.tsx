"use client";

import { useEffect } from "react";

export default function GlobalRootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("NOVA Store Global Root Error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-white px-5 py-16 text-[#18181B]">
        <div className="w-full max-w-lg rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-8 text-center">
          <span className="inline-block rounded-md bg-[#FBBF24] px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">
            NOVA Store
          </span>
          <h1 className="mt-4 text-2xl font-bold text-[#18181B]">
            Something went wrong
          </h1>
          <p className="mt-2 text-sm text-[#71717A]">
            An unexpected application error occurred. Please retry loading the
            page.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-lg bg-[#FBBF24] px-6 py-3 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
