"use client";

import { useState, type KeyboardEvent } from "react";
import { validateImageUrls } from "@/lib/image-utils";
import SafeProductImage from "@/components/store/safe-product-image";

type ProductImageManagerProps = {
  images: string[];
  onChange: (nextImages: string[]) => void;
  error?: string;
};

export default function ProductImageManager({
  images,
  onChange,
  error,
}: ProductImageManagerProps) {
  const [urlInput, setUrlInput] = useState("");
  const [inputError, setInputError] = useState("");
  const [brokenMap, setBrokenMap] = useState<Record<string, boolean>>({});

  const addUrls = () => {
    const rawEntries = urlInput
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (rawEntries.length === 0) {
      setInputError("Please enter one or more valid http(s) image URLs.");
      return;
    }

    const { validUrls, invalidUrls } = validateImageUrls(rawEntries);
    if (invalidUrls.length > 0) {
      setInputError(
        `Invalid URL format: "${invalidUrls[0]}". Use a full https:// or http:// image URL.`
      );
      return;
    }

    const next = [...images];
    for (const url of validUrls) {
      if (!next.includes(url)) {
        next.push(url);
      }
    }

    onChange(next);
    setUrlInput("");
    setInputError("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      addUrls();
    }
  };

  const handleRemove = (indexToRemove: number) => {
    onChange(images.filter((_, index) => index !== indexToRemove));
  };

  const handleSetPrimary = (indexToPromote: number) => {
    if (indexToPromote === 0 || indexToPromote >= images.length) return;
    const selected = images[indexToPromote];
    const remaining = images.filter((_, index) => index !== indexToPromote);
    onChange([selected, ...remaining]);
  };

  return (
    <div className="rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#18181B]">
            Product Images <span className="text-red-600">*</span>
          </h3>
          <p className="mt-1 text-xs text-[#71717A]">
            URL-based image management: add valid image URLs below. The first
            image is used as the primary storefront card photo.
          </p>
        </div>

        <span className="rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-semibold text-[#18181B]">
          {images.length} {images.length === 1 ? "image" : "images"}
        </span>
      </div>

      {/* Add Image URL Input */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-start">
        <textarea
          rows={2}
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            if (inputError) setInputError("");
          }}
          onKeyDown={handleKeyDown}
          placeholder="https://images.unsplash.com/photo-... (separate multiple URLs with commas or new lines)"
          aria-label="Product image URL input"
          className={`min-w-0 flex-1 rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none placeholder:text-[#71717A] ${
            inputError || error
              ? "border-red-400 focus:border-red-500"
              : "border-[#E4E4E7] focus:border-[#FBBF24]"
          }`}
        />

        <button
          type="button"
          onClick={addUrls}
          className="shrink-0 rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          + Add Image URL
        </button>
      </div>

      {(inputError || error) && (
        <p className="mt-2 text-xs font-medium text-red-600">
          {inputError || error}
        </p>
      )}

      {/* Image Previews */}
      {images.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#E4E4E7] bg-white px-4 py-8 text-center text-xs text-[#71717A]">
          No product images added yet. Add at least one image URL above to
          preview it here.
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((url, index) => {
            const isPrimary = index === 0;
            const isBroken = Boolean(brokenMap[url]);

            return (
              <div
                key={`${url}-${index}`}
                className={`overflow-hidden rounded-xl border bg-white ${
                  isPrimary ? "border-[#FBBF24]" : "border-[#E4E4E7]"
                }`}
              >
                <div className="relative h-40 w-full overflow-hidden bg-[#F8F8F8]">
                  <SafeProductImage
                    src={url}
                    alt={`Product preview ${index + 1}`}
                    onErrorStateChange={(failed) =>
                      setBrokenMap((prev) => ({ ...prev, [url]: failed }))
                    }
                  />

                  {isPrimary && (
                    <span className="absolute left-2.5 top-2.5 rounded-md bg-[#FBBF24] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black">
                      Primary
                    </span>
                  )}

                  {isBroken && (
                    <span className="absolute right-2.5 top-2.5 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                      Broken URL
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 p-3">
                  <p
                    title={url}
                    className="truncate text-xs text-[#71717A]"
                  >
                    {url}
                  </p>

                  <div className="flex items-center justify-between gap-2">
                    {isPrimary ? (
                      <span className="text-[11px] font-semibold text-amber-700">
                        Main storefront image
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(index)}
                        className="rounded-md border border-[#E4E4E7] bg-[#F8F8F8] px-2.5 py-1 text-[11px] font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                      >
                        Set as Primary
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleRemove(index)}
                      className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
