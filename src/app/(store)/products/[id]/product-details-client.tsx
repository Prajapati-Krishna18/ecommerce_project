"use client";

import { useState } from "react";
import Link from "next/link";
import type { ProductDTO } from "@/lib/products-service";
import type {
  RatingSummaryDTO,
  ReviewDTO,
  ReviewEligibilityDTO,
} from "@/lib/reviews-types";
import ProductReviews from "@/components/store/product-reviews";
import SafeProductImage from "@/components/store/safe-product-image";
import { useCartStore } from "@/lib/stores/cart.store";
import { useWishlistStore } from "@/lib/stores/wishlist.store";

export default function ProductDetailsClient({
  product,
  relatedProducts,
  initialReviews,
  initialSummary,
  initialEligibility,
}: {
  product: ProductDTO;
  relatedProducts: ProductDTO[];
  initialReviews: ReviewDTO[];
  initialSummary: RatingSummaryDTO;
  initialEligibility: ReviewEligibilityDTO;
}) {
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.colors[0] ?? "");
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [cartAddedMessage, setCartAddedMessage] = useState("");
  const [cartErrorMessage, setCartErrorMessage] = useState("");
  const [ratingSummary, setRatingSummary] =
    useState<RatingSummaryDTO>(initialSummary);

  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleItem);
  const isWishlisted = useWishlistStore((state) =>
    state.productIds.includes(product.id)
  );

  const discount =
    product.originalPrice > product.price
      ? Math.round(
          ((product.originalPrice - product.price) / product.originalPrice) *
            100
        )
      : 0;

  const handleAddToCart = () => {
    setCartErrorMessage("");
    setCartAddedMessage("");

    const variantParts = [selectedColor, selectedSize].filter(Boolean);
    const result = addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images[0] ?? "",
      variant: variantParts.join(" / ") || "Standard",
      quantity,
      stock: product.stock,
    });

    if (!result.ok) {
      setCartErrorMessage(
        result.error ?? `Unable to add ${product.name} to your cart.`
      );
      return;
    }

    setCartAddedMessage(
      `${quantity} × ${product.name} added to your cart.`
    );
  };

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:py-10 lg:px-8">
        {/* Top Navigation & Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-sm text-[#71717A]"
          >
            <Link href="/" className="transition hover:text-[#18181B]">
              Home
            </Link>
            <span>/</span>
            <Link href="/products" className="transition hover:text-[#18181B]">
              Products
            </Link>
            <span>/</span>
            <Link
              href={`/categories/${product.categorySlug}`}
              className="transition hover:text-[#18181B]"
            >
              {product.category}
            </Link>
            <span>/</span>
            <span className="font-medium text-[#18181B]">{product.name}</span>
          </nav>

          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
          >
            ← Back to Products
          </Link>
        </div>

        {/* Product Main Section */}
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Image Gallery */}
          <div>
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]">
              <SafeProductImage
                src={product.images[selectedImage] ?? product.images[0]}
                alt={product.name}
                loading="eager"
                className="h-full w-full object-cover object-center"
              />

              {discount > 0 && (
                <span className="absolute left-4 top-4 rounded-md bg-[#FBBF24] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-black">
                  {discount}% OFF
                </span>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3">
                {product.images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    className={`aspect-square overflow-hidden rounded-xl border-2 bg-[#F8F8F8] transition ${
                      selectedImage === index
                        ? "border-[#FBBF24]"
                        : "border-[#E4E4E7] hover:border-zinc-400"
                    }`}
                  >
                    <SafeProductImage
                      src={image}
                      alt={`${product.name} thumbnail ${index + 1}`}
                      sizes="120px"
                      className="h-full w-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-600">
              <span>{product.brand}</span>
              <span className="text-[#71717A]">•</span>
              <Link
                href={`/categories/${product.categorySlug}`}
                className="hover:underline"
              >
                {product.category}
              </Link>
              <span className="text-[#71717A]">•</span>
              <Link
                href={`/categories/${product.categorySlug}/${product.subCategorySlug}`}
                className="text-[#71717A] hover:text-[#18181B]"
              >
                {product.subCategory}
              </Link>
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold text-[#FBBF24]">
                {ratingSummary.averageRating > 0
                  ? "★".repeat(Math.max(1, Math.round(ratingSummary.averageRating)))
                  : "☆☆☆☆☆"}
              </span>
              <span className="font-semibold text-[#18181B]">
                {ratingSummary.averageRating.toFixed(1)}
              </span>
              <a
                href="#reviews"
                className="text-[#71717A] underline underline-offset-4 hover:text-[#18181B]"
              >
                ({ratingSummary.totalReviews}{" "}
                {ratingSummary.totalReviews === 1 ? "review" : "reviews"})
              </a>
              <span className="text-xs text-[#71717A]">• SKU: {product.sku}</span>
            </div>

            {/* Pricing */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold text-[#18181B]">
                ₹{product.price.toLocaleString("en-IN")}
              </span>

              {product.originalPrice > product.price && (
                <span className="text-lg text-[#71717A] line-through">
                  ₹{product.originalPrice.toLocaleString("en-IN")}
                </span>
              )}

              {discount > 0 && (
                <span className="rounded-md border border-[#FBBF24] bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
                  Save {discount}%
                </span>
              )}
            </div>

            {/* Stock Availability */}
            <div className="mt-5">
              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
                  ● In Stock ({product.stock} available)
                </span>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3.5 py-1 text-xs font-semibold text-red-700">
                  ● Currently Out of Stock
                </span>
              )}
            </div>

            {/* Description */}
            <p className="mt-6 leading-7 text-[#71717A]">
              {product.description}
            </p>

            {/* Key Features */}
            {product.features.length > 0 && (
              <div className="mt-6 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-5">
                <h2 className="text-sm font-bold text-[#18181B]">
                  Key Features
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#71717A]">
                  {product.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <span className="font-bold text-amber-600">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Color Variants */}
            {product.colors.length > 0 && (
              <div className="mt-7">
                <h3 className="text-sm font-bold text-[#18181B]">
                  Color:{" "}
                  <span className="font-normal text-[#71717A]">
                    {selectedColor}
                  </span>
                </h3>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`rounded-lg border px-4 py-2 text-sm transition ${
                        selectedColor === color
                          ? "border-[#FBBF24] bg-[#FBBF24] font-semibold text-black"
                          : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Variants */}
            {product.sizes.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-bold text-[#18181B]">
                  Option / Size:{" "}
                  <span className="font-normal text-[#71717A]">
                    {selectedSize}
                  </span>
                </h3>

                <div className="mt-3 flex flex-wrap gap-2.5">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-12 rounded-lg border px-4 py-2 text-sm transition ${
                        selectedSize === size
                          ? "border-[#FBBF24] bg-[#FBBF24] font-semibold text-black"
                          : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Selector */}
            <div className="mt-7">
              <h3 className="text-sm font-bold text-[#18181B]">Quantity</h3>

              <div className="mt-3 inline-flex items-center overflow-hidden rounded-lg border border-[#E4E4E7] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="h-11 w-11 text-lg font-medium text-[#18181B] transition hover:bg-[#F8F8F8] disabled:opacity-40"
                >
                  −
                </button>

                <span className="w-12 text-center text-sm font-semibold text-[#18181B]">
                  {quantity}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock, q + 1))
                  }
                  disabled={quantity >= product.stock}
                  aria-label="Increase quantity"
                  className="h-11 w-11 text-lg font-medium text-[#18181B] transition hover:bg-[#F8F8F8] disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                className="flex-1 rounded-lg bg-[#FBBF24] px-7 py-4 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {product.stock === 0 ? "Out of Stock" : "Add to Cart →"}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id, product)}
                className={`rounded-lg border px-6 py-4 text-sm font-semibold transition ${
                  isWishlisted
                    ? "border-[#FBBF24] bg-amber-50 text-[#18181B]"
                    : "border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24] hover:bg-amber-50"
                }`}
              >
                {isWishlisted ? "♥ Saved to Wishlist" : "♡ Add to Wishlist"}
              </button>
            </div>

            {cartErrorMessage && (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <span className="font-medium">{cartErrorMessage}</span>
                <button
                  type="button"
                  onClick={() => setCartErrorMessage("")}
                  aria-label="Dismiss error"
                  className="text-lg leading-none text-red-500 hover:text-red-700"
                >
                  ×
                </button>
              </div>
            )}

            {cartAddedMessage && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]">
                <span className="font-medium">{cartAddedMessage}</span>
                <div className="flex items-center gap-4">
                  <Link
                    href="/cart"
                    className="font-semibold text-amber-700 underline underline-offset-4 hover:text-[#18181B]"
                  >
                    View Cart →
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCartAddedMessage("")}
                    aria-label="Dismiss message"
                    className="text-lg leading-none text-[#71717A] hover:text-[#18181B]"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {/* Service Highlights */}
            <div className="mt-8 grid grid-cols-1 gap-3 border-t border-[#E4E4E7] pt-6 text-sm text-[#71717A] sm:grid-cols-3">
              <div className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3">
                <p className="font-semibold text-[#18181B]">Free Delivery</p>
                <p className="mt-0.5 text-xs">On orders over ₹2,000</p>
              </div>
              <div className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3">
                <p className="font-semibold text-[#18181B]">Easy Returns</p>
                <p className="mt-0.5 text-xs">7-day hassle-free exchange</p>
              </div>
              <div className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3">
                <p className="font-semibold text-[#18181B]">1-Year Warranty</p>
                <p className="mt-0.5 text-xs">Quality guaranteed by NOVA</p>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Ratings Section */}
        <ProductReviews
          productId={product.id}
          productName={product.name}
          initialReviews={initialReviews}
          initialSummary={initialSummary}
          initialEligibility={initialEligibility}
          onSummaryChange={setRatingSummary}
        />

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-[#E4E4E7] pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
                  You Might Also Like
                </p>
                <h2 className="mt-2 text-2xl font-bold text-[#18181B]">
                  Related Products
                </h2>
              </div>

              <Link
                href="/products"
                className="text-sm font-semibold text-[#18181B] underline underline-offset-4 hover:text-amber-600"
              >
                Explore all products →
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((item) => (
                <article
                  key={item.id}
                  className="group overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
                >
                  <Link
                    href={`/products/${item.id}`}
                    className="relative block h-56 w-full overflow-hidden bg-[#F8F8F8]"
                  >
                    <SafeProductImage
                      src={item.images[0]}
                      alt={item.name}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                    {item.featured && (
                      <span className="absolute left-3 top-3 rounded-md bg-[#FBBF24] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black">
                        Featured
                      </span>
                    )}
                  </Link>

                  <div className="p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-600">
                      {item.category}
                    </p>

                    <Link href={`/products/${item.id}`}>
                      <h3 className="mt-1.5 line-clamp-2 min-h-10 text-sm font-semibold text-[#18181B] transition hover:text-amber-600">
                        {item.name}
                      </h3>
                    </Link>

                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <span className="font-medium text-amber-600">
                        ★ {item.rating.toFixed(1)}
                      </span>
                      <span className="text-[#71717A]">
                        ({item.numReviews})
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <span className="text-base font-bold text-[#18181B]">
                        ₹{item.price.toLocaleString("en-IN")}
                      </span>
                      {item.originalPrice > item.price && (
                        <span className="text-xs text-[#71717A] line-through">
                          ₹{item.originalPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
