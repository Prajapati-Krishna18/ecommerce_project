"use client";

import type { ProductDTO } from "@/lib/products-service";
import { useWishlistStore } from "@/lib/stores/wishlist.store";

type WishlistToggleButtonProps = {
  product: ProductDTO;
  className?: string;
};

export default function WishlistToggleButton({
  product,
  className = "",
}: WishlistToggleButtonProps) {
  const isWishlisted = useWishlistStore((state) =>
    state.productIds.includes(product.id)
  );
  const toggleItem = useWishlistStore((state) => state.toggleItem);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleItem(product.id, product);
      }}
      aria-label={
        isWishlisted
          ? `Remove ${product.name} from wishlist`
          : `Add ${product.name} to wishlist`
      }
      aria-pressed={isWishlisted}
      className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
        isWishlisted
          ? "border-[#FBBF24] bg-[#FBBF24] text-black"
          : "border-[#E4E4E7] bg-white/95 text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
      } ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill={isWishlisted ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
        />
      </svg>
    </button>
  );
}
