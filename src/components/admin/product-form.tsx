"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { categoriesData } from "@/lib/data/categories";
import type { ProductDTO } from "@/lib/products-service";
import {
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from "@/lib/product-constants";
import { productFormSchema, type ProductFormValues } from "@/lib/validation";
import ProductImageManager from "@/components/admin/product-image-manager";

type ProductFormProps = {
  mode: "create" | "edit";
  initialProduct?: ProductDTO;
};

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ProductForm({ mode, initialProduct }: ProductFormProps) {
  const router = useRouter();

  const [slugEditedManually, setSlugEditedManually] = useState(mode === "edit");
  const [statusError, setStatusError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [savedProductId, setSavedProductId] = useState(
    initialProduct?.id ?? ""
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: initialProduct?.name ?? "",
      slug: initialProduct?.slug ?? "",
      sku: initialProduct?.sku ?? "",
      brand: initialProduct?.brand ?? "",
      category: initialProduct?.category ?? "Electronics",
      subCategory: initialProduct?.subCategory ?? "Audio",
      price: initialProduct ? String(initialProduct.price) : "",
      originalPrice: initialProduct ? String(initialProduct.originalPrice) : "",
      stock: initialProduct ? String(initialProduct.stock) : "0",
      shortDescription: initialProduct?.shortDescription ?? "",
      description: initialProduct?.description ?? "",
      images: initialProduct?.images ?? [],
      colors: initialProduct?.colors.join(", ") ?? "",
      sizes: initialProduct?.sizes.join(", ") ?? "",
      highlights: initialProduct?.features.join("\n") ?? "",
      featured: initialProduct?.featured ?? false,
      isActive: initialProduct?.isActive ?? true,
    },
  });

  const category = useWatch({ control, name: "category" });
  const images = useWatch({ control, name: "images" });
  const selectedCategoryInfo = categoriesData.find(
    (c) => c.name === category
  );

  const onSubmit = async (values: ProductFormValues) => {
    setStatusError("");
    setSuccessMessage("");

    const specifications: Record<string, string> = {};
    if (values.colors.trim()) specifications.Colors = values.colors.trim();
    if (values.sizes.trim()) specifications.Options = values.sizes.trim();
    const cleanedHighlights = values.highlights
      .split(/\r?\n|\|/)
      .map((item) => item.trim())
      .filter(Boolean)
      .join(" | ");
    if (cleanedHighlights) specifications.Highlights = cleanedHighlights;

    const payload = {
      name: values.name.trim(),
      slug: toSlug(values.slug),
      sku: values.sku.trim().toUpperCase(),
      brand: values.brand.trim(),
      category: values.category,
      subCategory: values.subCategory.trim(),
      price: Number(values.price),
      originalPrice:
        values.originalPrice.trim() === ""
          ? Number(values.price)
          : Number(values.originalPrice),
      stock: Number(values.stock),
      shortDescription: values.shortDescription.trim(),
      description: values.description.trim(),
      images: values.images,
      featured: values.featured,
      isActive: values.isActive,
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
        fieldErrors?: Partial<Record<keyof ProductFormValues, string>>;
        product?: ProductDTO;
      };

      if (!response.ok) {
        if (data.fieldErrors) {
          for (const [key, msg] of Object.entries(data.fieldErrors)) {
            if (msg) {
              setError(key as keyof ProductFormValues, {
                type: "server",
                message: msg,
              });
            }
          }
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
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () => {
        setStatusError("Please fix the highlighted fields before saving.");
      })}
      noValidate
      className="space-y-6"
    >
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
              placeholder="e.g. Studio Wireless Headphones"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "prod-name-error" : undefined}
              {...register("name", {
                onChange: (e) => {
                  if (!slugEditedManually) {
                    setValue("slug", toSlug(e.target.value), {
                      shouldValidate: true,
                    });
                  }
                },
              })}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.name
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.name && (
              <p
                id="prod-name-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.name.message}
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
              placeholder="studio-wireless-headphones"
              aria-invalid={Boolean(errors.slug)}
              aria-describedby={errors.slug ? "prod-slug-error" : undefined}
              {...register("slug", {
                onChange: () => setSlugEditedManually(true),
              })}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.slug
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.slug && (
              <p
                id="prod-slug-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.slug.message}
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
              placeholder="NOVA-ELEC-015"
              aria-invalid={Boolean(errors.sku)}
              aria-describedby={errors.sku ? "prod-sku-error" : undefined}
              {...register("sku", {
                onChange: (e) => {
                  setValue("sku", e.target.value.toUpperCase());
                },
              })}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm uppercase text-[#18181B] outline-none ${
                errors.sku
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.sku && (
              <p
                id="prod-sku-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.sku.message}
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
              placeholder="NOVA, SoundMax, Urban, Classic"
              aria-invalid={Boolean(errors.brand)}
              aria-describedby={errors.brand ? "prod-brand-error" : undefined}
              {...register("brand")}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.brand
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.brand && (
              <p
                id="prod-brand-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.brand.message}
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
              aria-invalid={Boolean(errors.category)}
              aria-describedby={
                errors.category ? "prod-category-error" : undefined
              }
              {...register("category", {
                onChange: (e) => {
                  const nextCat = e.target.value as ProductCategory;
                  const catInfo = categoriesData.find(
                    (c) => c.name === nextCat
                  );
                  if (catInfo && catInfo.subCategories.length > 0) {
                    setValue("subCategory", catInfo.subCategories[0].name, {
                      shouldValidate: true,
                    });
                  }
                },
              })}
              className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p
                id="prod-category-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.category.message}
              </p>
            )}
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
              placeholder="e.g. Audio, Shoes, Home Decor"
              aria-invalid={Boolean(errors.subCategory)}
              aria-describedby={
                errors.subCategory ? "prod-subcategory-error" : undefined
              }
              {...register("subCategory")}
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
              <p
                id="prod-subcategory-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.subCategory.message}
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
              placeholder="2499"
              aria-invalid={Boolean(errors.price)}
              aria-describedby={errors.price ? "prod-price-error" : undefined}
              {...register("price")}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.price
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.price && (
              <p
                id="prod-price-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.price.message}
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
              placeholder="3499"
              aria-invalid={Boolean(errors.originalPrice)}
              aria-describedby={
                errors.originalPrice ? "prod-orig-price-error" : undefined
              }
              {...register("originalPrice")}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.originalPrice
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.originalPrice && (
              <p
                id="prod-orig-price-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.originalPrice.message}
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
              placeholder="25"
              aria-invalid={Boolean(errors.stock)}
              aria-describedby={errors.stock ? "prod-stock-error" : undefined}
              {...register("stock")}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.stock
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.stock && (
              <p
                id="prod-stock-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.stock.message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-6 border-t border-[#E4E4E7] pt-5">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#18181B]">
            <input
              type="checkbox"
              {...register("isActive")}
              className="h-4 w-4 accent-[#FBBF24]"
            />
            Available on storefront (Active)
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#18181B]">
            <input
              type="checkbox"
              {...register("featured")}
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
              placeholder="Concise one-line summary shown on cards and previews"
              aria-invalid={Boolean(errors.shortDescription)}
              aria-describedby={
                errors.shortDescription ? "prod-short-desc-error" : undefined
              }
              {...register("shortDescription")}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.shortDescription
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.shortDescription && (
              <p
                id="prod-short-desc-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.shortDescription.message}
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
              placeholder="Detailed product overview, materials, and usage notes"
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "prod-desc-error" : undefined
              }
              {...register("description")}
              className={`mt-1.5 w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#18181B] outline-none ${
                errors.description
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.description && (
              <p
                id="prod-desc-error"
                role="alert"
                className="mt-1 text-xs font-medium text-red-600"
              >
                {errors.description.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Image Management */}
      <ProductImageManager
        images={images}
        onChange={(next) => {
          setValue("images", next, { shouldValidate: true });
        }}
        error={errors.images?.message}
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
              placeholder="Black, White, Silver"
              {...register("colors")}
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
              placeholder="Standard, Large"
              {...register("sizes")}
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
              placeholder={
                "Active Noise Cancellation\n40-hour battery life\nUSB-C fast charging"
              }
              {...register("highlights")}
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
