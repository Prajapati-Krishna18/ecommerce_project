"use client";

import { useState } from "react";
import Image from "next/image";
import { isConfiguredImageHost } from "@/lib/image-utils";

type SafeProductImageProps = {
  src?: string;
  alt: string;
  className?: string;
  sizes?: string;
  loading?: "lazy" | "eager";
  onErrorStateChange?: (failed: boolean) => void;
};

export default function SafeProductImage({
  src,
  alt,
  className = "h-full w-full object-cover object-center",
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw",
  loading = "lazy",
  onErrorStateChange,
}: SafeProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = src?.trim() ?? "";
  const isBroken = !trimmed || failedSrc === trimmed;

  if (isBroken) {
    return (
      <div
        role="img"
        aria-label={alt}
        className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-[#F8F8F8] p-3 text-center text-[#71717A]"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="h-7 w-7 opacity-70"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
          />
        </svg>
        <span className="text-[11px] font-medium">Image unavailable</span>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <Image
        src={trimmed}
        alt={alt}
        fill
        sizes={sizes}
        priority={loading === "eager"}
        unoptimized={!isConfiguredImageHost(trimmed)}
        onLoad={() => onErrorStateChange?.(false)}
        onError={() => {
          setFailedSrc(trimmed);
          onErrorStateChange?.(true);
        }}
        className={className}
      />
    </div>
  );
}
