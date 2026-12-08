"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { categoriesData } from "@/lib/data/categories";
import { validateImageUrls } from "@/lib/image-utils";
import type { ProductDTO } from "@/lib/products-service";
import {
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from "@/lib/product-constants";
import ProductImageManager from "@/components/admin/product-image-manager";

type ProductFormProps = {
  mode: "create" | "edit";
  initialProduct?: ProductDTO;
};

type FormErrors = Record<string, string>;

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ProductForm({ mode, initialProduct }: ProductFormProps) {
  const router = useRouter();

  const [name, setName] = useState(initialProduct?.name ?? "");
  const [slug, setSlug] = useState(initialProduct?.slug ?? "");
  const [slugEditedManually, setSlugEditedManually] = useState(
    mode === "edit"
  );
  const [sku, setSku] = useState(initialProduct?.sku ?? "");
  const [brand, setBrand] = useState(initialProduct?.brand ?? "");
  const [category, setCategory] = useState<ProductCategory>(
    initialProduct?.category ?? "Electronics"
  );
  const [subCategory, setSubCategory] = useState(
    initialProduct?.subCategory ?? "Audio"
  );
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [originalPrice, setOriginalPrice] = useState(
    initialProduct ? String(initialProduct.originalPrice) : ""
  );
  const [stock, setStock] = useState(
    initialProduct ? String(initialProduct.stock) : "0"
  );
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription ?? ""
  );
  const [description, setDescription] = useState(
    initialProduct?.description ?? ""
  );
  const [images, setImages] = useState<string[]>(initialProduct?.images ?? []);
  const [colors, setColors] = useState(
    initialProduct?.colors.join(", ") ?? ""
  );
  const [sizes, setSizes] = useState(initialProduct?.sizes.join(", ") ?? "");
  const [highlights, setHighlights] = useState(
    initialProduct?.features.join("\n") ?? ""
  );
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [isActive, setIsActive] = useState(initialProduct?.isActive ?? true);

  const [errors, setErrors] = useState<FormErrors>({});
  const [statusError, setStatusError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [savedProductId, setSavedProductId] = useState(
    initialProduct?.id ?? ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCategoryInfo = categoriesData.find(
    (c) => c.name === category
  );

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEditedManually) {
      setSlug(toSlug(value));
    }
    setErrors((prev) => ({ ...prev, name: undefined as unknown as string }));
  };

  const validateClientForm = (): FormErrors => {
    const nextErrors: FormErrors = {};

    if (!name.trim() || name.trim().length > 160) {
      nextErrors.name = "Product name is required (max 160 characters).";
    }
    if (!toSlug(slug)) {
      nextErrors.slug = "A valid URL slug is required.";
    }
    if (!sku.trim()) {
      nextErrors.sku = "SKU is required.";
    }
    if (!brand.trim()) {
      nextErrors.brand = "Brand is required.";
    }
    if (!subCategory.trim()) {
      nextErrors.subCategory = "Subcategory is required.";
    }

    const numPrice = Number(price);
    if (price === "" || !Number.isFinite(numPrice) || numPrice < 0) {
      nextErrors.price = "Price must be a valid number (0 or greater).";
    }

    const numOriginalPrice =
      originalPrice === "" ? numPrice : Number(originalPrice);
    if (!Number.isFinite(numOriginalPrice) || numOriginalPrice < 0) {
      nextErrors.originalPrice =
        "Original price must be a valid number (0 or greater).";
    }

    const numStock = Number(stock);
    if (stock === "" || !Number.isInteger(numStock) || numStock < 0) {
      nextErrors.stock = "Stock quantity must be a whole number (0 or greater).";
    }

    if (!shortDescription.trim() || shortDescription.trim().length > 260) {
      nextErrors.shortDescription =
        "Short description is required (max 260 characters).";
    }
    if (!description.trim()) {
      nextErrors.description = "Full product description is required.";
    }

    const { validUrls, invalidUrls } = validateImageUrls(images);
    if (invalidUrls.length > 0) {
      nextErrors.images = `Invalid image URL: ${invalidUrls[0]}`;
    } else if (validUrls.length === 0) {
      nextErrors.images = "Add at least one valid product image URL.";
    }

    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setStatusError("");
    setSuccessMessage("");

    const validationErrors = validateClientForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setStatusError("Please fix the highlighted fields before saving.");
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const specifications: Record<string, string> = {};
    if (colors.trim()) specifications.Colors = colors.trim();
    if (sizes.trim()) specifications.Options = sizes.trim();
    const cleanedHighlights = highlights
      .split(/\r?\n|\|/)
      .map((item) => item.trim())
      .filter(Boolean)
      .join(" | ");
    if (cleanedHighlights) specifications.Highlights = cleanedHighlights;

    const payload = {
      name: name.trim(),
      slug: toSlug(slug),
      sku: sku.trim().toUpperCase(),
      brand: brand.trim(),
      category,
      subCategory: subCategory.trim(),
      price: Number(price),
      originalPrice: originalPrice === "" ? Number(price) : Number(originalPrice),
      stock: Number(stock),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      images,
      featured,
      isActive,
      specifications,
    };

    try {
      const endpoint =
        mode === "create"
          ? "/api/products"
          : `/api/products/${initialProduct?.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        fieldErrors?: FormErrors;
        product?: ProductDTO;
      };

      if (!response.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        setStatusError(data.error ?? "Failed to save product.");
        return;
      }

      if (data.product?.id) {
        setSavedProductId(data.product.id);
      }

      setSuccessMessage(
        data.message ??
          (mode === "create"
            ? "Product created successfully."
            : "Product updated successfully.")
      );

      router.refresh();
    } catch {
      setStatusError("Network error while saving product. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {statusError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {statusError}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
        >
          <span className="font-medium">{successMessage}</span>
          <div className="flex flex-wrap items-center gap-3">
            {savedProductId && (
              <Link
                href={`/products/${savedProductId}`}
                className="text-xs font-semibold text-amber-700 underline underline-offset-4 hover:text-[#18181B]"
              >
                View on Storefront →
              </Link>
            )}
            <Link
              href="/admin/products"
              className="rounded-lg bg-[#FBBF24] px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-amber-300"
            >
              Back to Products
            </Link>
          </div>
        </div>
      )}

      {/* Basic Details */}
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
        <h2 className="text-lg font-bold text-[#18181B]">Basic Details</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="prod-name"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Product Name <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-name"
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Studio Wireless Headphones"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.name
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-slug"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Slug <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-slug"
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugEditedManually(true);
                setSlug(e.target.value);
                setErrors((prev) => ({ ...prev, slug: "" }));
              }}
              placeholder="studio-wireless-headphones"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.slug
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.slug && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.slug}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-sku"
              className="block text-sm font-semibold text-[#18181B]"
            >
              SKU <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-sku"
              type="text"
              value={sku}
              onChange={(e) => {
                setSku(e.target.value.toUpperCase());
                setErrors((prev) => ({ ...prev, sku: "" }));
              }}
              placeholder="NOVA-ELEC-015"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm uppercase text-[#18181B] outline-none ${
                errors.sku
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.sku && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.sku}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-brand"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Brand <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-brand"
              type="text"
              value={brand}
              onChange={(e) => {
                setBrand(e.target.value);
                setErrors((prev) => ({ ...prev, brand: "" }));
              }}
              placeholder="NOVA, SoundMax, Urban, Classic"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.brand
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.brand && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.brand}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-category"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Category <span className="text-red-600">*</span>
            </label>
            <select
              id="prod-category"
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value as ProductCategory;
                setCategory(nextCat);
                const catInfo = categoriesData.find((c) => c.name === nextCat);
                if (catInfo && catInfo.subCategories.length > 0) {
                  setSubCategory(catInfo.subCategories[0].name);
                }
              }}
              className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="prod-subcategory"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Subcategory <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-subcategory"
              list="subcategory-suggestions"
              type="text"
              value={subCategory}
              onChange={(e) => {
                setSubCategory(e.target.value);
                setErrors((prev) => ({ ...prev, subCategory: "" }));
              }}
              placeholder="e.g. Audio, Shoes, Home Decor"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.subCategory
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            <datalist id="subcategory-suggestions">
              {selectedCategoryInfo?.subCategories.map((sub) => (
                <option key={sub.slug} value={sub.name} />
              ))}
            </datalist>
            {errors.subCategory && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.subCategory}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Pricing & Inventory */}
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
        <h2 className="text-lg font-bold text-[#18181B]">
          Pricing &amp; Inventory
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="prod-price"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Price (₹) <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-price"
              type="number"
              min="0"
              step="1"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                setErrors((prev) => ({ ...prev, price: "" }));
              }}
              placeholder="2499"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.price
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.price && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.price}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-original-price"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Original Price (₹)
            </label>
            <input
              id="prod-original-price"
              type="number"
              min="0"
              step="1"
              value={originalPrice}
              onChange={(e) => {
                setOriginalPrice(e.target.value);
                setErrors((prev) => ({ ...prev, originalPrice: "" }));
              }}
              placeholder="3499"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.originalPrice
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.originalPrice && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.originalPrice}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-stock"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Stock Quantity <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-stock"
              type="number"
              min="0"
              step="1"
              value={stock}
              onChange={(e) => {
                setStock(e.target.value);
                setErrors((prev) => ({ ...prev, stock: "" }));
              }}
              placeholder="25"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.stock
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.stock && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.stock}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-6 border-t border-[#E4E4E7] pt-5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#18181B]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#FBBF24]"
            />
            Available on storefront (Active)
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#18181B]">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#FBBF24]"
            />
            Featured product
          </label>
        </div>
      </div>

      {/* Descriptions */}
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
        <h2 className="text-lg font-bold text-[#18181B]">Descriptions</h2>
        <div className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="prod-short-desc"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Short Description <span className="text-red-600">*</span>
            </label>
            <input
              id="prod-short-desc"
              type="text"
              maxLength={260}
              value={shortDescription}
              onChange={(e) => {
                setShortDescription(e.target.value);
                setErrors((prev) => ({ ...prev, shortDescription: "" }));
              }}
              placeholder="Concise one-line summary shown on cards and previews"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.shortDescription
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.shortDescription && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.shortDescription}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="prod-desc"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Full Description <span className="text-red-600">*</span>
            </label>
            <textarea
              id="prod-desc"
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setErrors((prev) => ({ ...prev, description: "" }));
              }}
              placeholder="Detailed product overview, materials, and usage notes"
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.description
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {errors.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Image Management */}
      <ProductImageManager
        images={images}
        onChange={(next) => {
          setImages(next);
          setErrors((prev) => ({ ...prev, images: "" }));
        }}
        error={errors.images}
      />

      {/* Variants & Key Features */}
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
        <h2 className="text-lg font-bold text-[#18181B]">
          Variants &amp; Specifications
        </h2>
        <p className="mt-1 text-xs text-[#71717A]">
          Optional variant options and key feature highlights displayed on the
          product details page.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prod-colors"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Colors (comma-separated)
            </label>
            <input
              id="prod-colors"
              type="text"
              value={colors}
              onChange={(e) => setColors(e.target.value)}
              placeholder="Black, White, Silver"
              className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
            />
          </div>

          <div>
            <label
              htmlFor="prod-sizes"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Sizes / Options (comma-separated)
            </label>
            <input
              id="prod-sizes"
              type="text"
              value={sizes}
              onChange={(e) => setSizes(e.target.value)}
              placeholder="Standard, Large"
              className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="prod-highlights"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Key Features (one per line)
            </label>
            <textarea
              id="prod-highlights"
              rows={3}
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              placeholder={"Active Noise Cancellation\n40-hour battery life\nUSB-C fast charging"}
              className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
            />
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/admin/products"
          className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#FBBF24] px-7 py-3 text-sm font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting
            ? mode === "create"
              ? "Creating product..."
              : "Saving changes..."
            : mode === "create"
              ? "Create Product →"
              : "Save Changes →"}
        </button>
      </div>
    </form>
  );
}
