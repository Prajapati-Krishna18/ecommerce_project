"use server";

import mongoose from "mongoose";
import { revalidatePath, revalidateTag } from "next/cache";
import { getCurrentUser } from "@/lib/auth-helpers";
import {
  ContactServiceError,
  updateAdminContactInquiry,
} from "@/lib/contact-service";
import type { ContactInquiryDTO } from "@/lib/contact-types";
import { connectDB } from "@/lib/mongodb";
import {
  OrderServiceError,
  updateOrderStatusByAdmin,
  type OrderDTO,
} from "@/lib/orders-service";
import {
  resolveCategoryName,
  serializeProduct,
  type ProductDTO,
} from "@/lib/products-service";
import { moderateAdminReview, ReviewServiceError } from "@/lib/reviews-service";
import {
  adminContactUpdateSchema,
  adminOrderStatusSchema,
  adminReviewModerationSchema,
  productFormSchema,
  zodFieldErrors,
  type ProductFormValues,
} from "@/lib/validation";
import Product, { type IProduct } from "@/models/Product";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildSpecsFromProductForm(values: ProductFormValues): Record<string, string> {
  const specifications: Record<string, string> = {};
  if (values.colors.trim()) specifications.Colors = values.colors.trim();
  if (values.sizes.trim()) specifications.Options = values.sizes.trim();
  const cleanedHighlights = values.highlights
    .split(/\r?\n|\|/)
    .map((item) => item.trim())
    .filter(Boolean)
    .join(" | ");
  if (cleanedHighlights) specifications.Highlights = cleanedHighlights;
  return specifications;
}

export async function createAdminProductAction(
  input: ProductFormValues
): Promise<{
  ok: boolean;
  product?: ProductDTO;
  error?: string;
  fieldErrors?: Record<string, string>;
}> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return { ok: false, error: "Forbidden. Admin role required." };
  }

  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error: Object.values(fieldErrors)[0] ?? "Validation failed.",
      fieldErrors,
    };
  }

  const v = parsed.data;
  const slug = slugify(v.slug || v.name);
  const category = resolveCategoryName(v.category);
  const sku = v.sku.trim().toUpperCase();

  if (!slug || !category) {
    return { ok: false, error: "Invalid product slug or category." };
  }

  await connectDB();

  const existing = await Product.findOne({ $or: [{ slug }, { sku }] })
    .select("slug sku")
    .lean();
  if (existing) {
    return {
      ok: false,
      error:
        existing.slug === slug
          ? "A product with this slug already exists."
          : "A product with this SKU already exists.",
    };
  }

  const price = Number(v.price);
  const originalPrice =
    v.originalPrice.trim() === "" ? price : Number(v.originalPrice);

  const created = await Product.create({
    name: v.name.trim(),
    slug,
    description: v.description.trim(),
    shortDescription: v.shortDescription.trim(),
    price,
    originalPrice,
    category,
    subCategory: v.subCategory.trim(),
    brand: v.brand.trim(),
    images: v.images,
    stock: Number(v.stock),
    sku,
    rating: 0,
    numReviews: 0,
    featured: v.featured,
    isActive: v.isActive,
    specifications: buildSpecsFromProductForm(v),
  });

  revalidatePath("/");
  revalidateTag("featured-products", { expire: 0 });
  revalidatePath("/products");
  revalidatePath("/categories");
  revalidatePath("/admin");
  revalidatePath("/admin/products");

  return {
    ok: true,
    product: serializeProduct(
      created.toObject() as IProduct & { _id: mongoose.Types.ObjectId }
    ),
  };
}

export async function updateAdminProductAction(
  productId: string,
  input: ProductFormValues
): Promise<{
  ok: boolean;
  product?: ProductDTO;
  error?: string;
  fieldErrors?: Record<string, string>;
}> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return { ok: false, error: "Forbidden. Admin role required." };
  }

  if (!mongoose.isValidObjectId(productId)) {
    return { ok: false, error: "Invalid product ID." };
  }

  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error: Object.values(fieldErrors)[0] ?? "Validation failed.",
      fieldErrors,
    };
  }

  const v = parsed.data;
  const slug = slugify(v.slug || v.name);
  const category = resolveCategoryName(v.category);
  const sku = v.sku.trim().toUpperCase();

  if (!slug || !category) {
    return { ok: false, error: "Invalid product slug or category." };
  }

  await connectDB();

  const conflict = await Product.findOne({
    _id: { $ne: productId },
    $or: [{ slug }, { sku }],
  })
    .select("slug sku")
    .lean();

  if (conflict) {
    return {
      ok: false,
      error: "Another product already uses this slug or SKU.",
    };
  }

  const price = Number(v.price);
  const originalPrice =
    v.originalPrice.trim() === "" ? price : Number(v.originalPrice);

  const updated = await Product.findByIdAndUpdate(
    productId,
    {
      $set: {
        name: v.name.trim(),
        slug,
        description: v.description.trim(),
        shortDescription: v.shortDescription.trim(),
        price,
        originalPrice,
        category,
        subCategory: v.subCategory.trim(),
        brand: v.brand.trim(),
        images: v.images,
        stock: Number(v.stock),
        sku,
        featured: v.featured,
        isActive: v.isActive,
        specifications: buildSpecsFromProductForm(v),
      },
    },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!updated) {
    return { ok: false, error: "Product not found." };
  }

  revalidatePath("/");
  revalidateTag("featured-products", { expire: 0 });
  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  revalidatePath("/categories");
  revalidatePath("/admin");
  revalidatePath("/admin/products");

  return {
    ok: true,
    product: serializeProduct(
      updated as IProduct & { _id: mongoose.Types.ObjectId }
    ),
  };
}

export async function deleteAdminProductAction(productId: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return { ok: false, error: "Forbidden. Admin role required." };
  }

  if (!mongoose.isValidObjectId(productId)) {
    return { ok: false, error: "Invalid product ID." };
  }

  await connectDB();
  const deleted = await Product.findByIdAndDelete(productId).select("_id").lean();
  if (!deleted) {
    return { ok: false, error: "Product not found." };
  }

  revalidatePath("/");
  revalidateTag("featured-products", { expire: 0 });
  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  revalidatePath("/categories");
  revalidatePath("/admin");
  revalidatePath("/admin/products");

  return { ok: true };
}

export async function updateAdminOrderStatusAction(
  idOrNumber: string,
  input: { orderStatus: string; reason?: string }
): Promise<{
  ok: boolean;
  order?: OrderDTO;
  statusChanged?: boolean;
  error?: string;
}> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return { ok: false, error: "Forbidden. Admin role required." };
  }

  const parsed = adminOrderStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid order status payload." };
  }

  try {
    const result = await updateOrderStatusByAdmin(
      idOrNumber,
      parsed.data.orderStatus,
      parsed.data.reason,
      admin.id
    );

    revalidatePath("/admin/orders");
    revalidatePath("/admin/reports");
    revalidatePath("/orders");
    revalidatePath(`/orders/${result.order.id}`);

    return {
      ok: true,
      order: result.order,
      statusChanged: result.statusChanged,
    };
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return { ok: false, error: error.message };
    }
    console.error("updateAdminOrderStatusAction error:", error);
    return { ok: false, error: "Unable to update order status." };
  }
}

export async function moderateAdminReviewAction(
  reviewId: string,
  input: { action: "HIDE" | "RESTORE" | "DELETE"; reason?: string }
): Promise<{ ok: boolean; deleted?: boolean; error?: string }> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return { ok: false, error: "Forbidden. Admin role required." };
  }

  const parsed = adminReviewModerationSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid review moderation payload." };
  }

  try {
    const result = await moderateAdminReview(
      admin.id,
      reviewId,
      parsed.data.action,
      parsed.data.reason
    );

    revalidatePath("/admin/reviews");
    revalidatePath("/products");
    revalidatePath(`/products/${result.productId}`);
    revalidatePath("/account/reviews");

    return { ok: true, deleted: result.action === "DELETE" };
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return { ok: false, error: error.message };
    }
    console.error("moderateAdminReviewAction error:", error);
    return { ok: false, error: "Unable to moderate review." };
  }
}

export async function updateAdminContactAction(
  inquiryId: string,
  input: { status: "NEW" | "IN_PROGRESS" | "RESOLVED"; adminNotes?: string }
): Promise<{
  ok: boolean;
  inquiry?: ContactInquiryDTO;
  error?: string;
}> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return { ok: false, error: "Forbidden. Admin role required." };
  }

  const parsed = adminContactUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid contact inquiry update payload." };
  }

  try {
    const inquiry = await updateAdminContactInquiry(inquiryId, parsed.data);
    revalidatePath("/admin/contact");
    return { ok: true, inquiry };
  } catch (error) {
    if (error instanceof ContactServiceError) {
      return { ok: false, error: error.message };
    }
    console.error("updateAdminContactAction error:", error);
    return { ok: false, error: "Unable to update contact inquiry." };
  }
}
