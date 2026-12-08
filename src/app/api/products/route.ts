import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, requireApiAdmin } from "@/lib/auth-helpers";
import { validateImageUrls } from "@/lib/image-utils";
import { connectDB } from "@/lib/mongodb";
import {
  parseProductSearchParams,
  queryProductsFromDB,
  resolveCategoryName,
  serializeProduct,
} from "@/lib/products-service";
import Product, { PRODUCT_CATEGORIES, type IProduct } from "@/models/Product";
import type mongoose from "mongoose";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const { filters, error } = parseProductSearchParams(searchParams);

    if (error || !filters) {
      return NextResponse.json(
        { error: error ?? "Invalid query parameters." },
        { status: 400 }
      );
    }

    const includeInactiveRequested =
      searchParams.get("includeInactive") === "true";
    let includeInactive = false;

    if (includeInactiveRequested) {
      const currentUser = await getCurrentUser();
      includeInactive = currentUser?.role === "ADMIN";
    }

    const result = await queryProductsFromDB({
      ...filters,
      includeInactive,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to fetch products." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const rawSlug =
      typeof body.slug === "string" && body.slug.trim()
        ? body.slug.trim()
        : name;
    const slug = slugify(rawSlug);
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const shortDescription =
      typeof body.shortDescription === "string" && body.shortDescription.trim()
        ? body.shortDescription.trim()
        : description.slice(0, 160);
    const price = Number(body.price);
    const originalPrice =
      body.originalPrice !== undefined ? Number(body.originalPrice) : price;
    const rawCategory =
      typeof body.category === "string" ? body.category.trim() : "";
    const category = resolveCategoryName(rawCategory);
    const subCategory =
      typeof body.subCategory === "string" ? body.subCategory.trim() : "";
    const brand = typeof body.brand === "string" ? body.brand.trim() : "";
    const sku =
      typeof body.sku === "string" ? body.sku.trim().toUpperCase() : "";
    const stock = body.stock !== undefined ? Number(body.stock) : 0;
    const featured = Boolean(body.featured);
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    const rawImages = Array.isArray(body.images)
      ? body.images.filter((img): img is string => typeof img === "string")
      : [];
    const { validUrls: images, invalidUrls } = validateImageUrls(rawImages);

    const specifications: Record<string, string> = {};
    if (body.specifications && typeof body.specifications === "object") {
      for (const [k, v] of Object.entries(
        body.specifications as Record<string, unknown>
      )) {
        if (typeof v === "string" && k.trim()) {
          specifications[k.trim()] = v.trim();
        }
      }
    }

    const fieldErrors: Record<string, string> = {};

    if (!name || name.length > 160) {
      fieldErrors.name = "Product name is required (max 160 characters).";
    }
    if (!slug) {
      fieldErrors.slug = "A valid slug is required.";
    }
    if (!description) {
      fieldErrors.description = "Product description is required.";
    }
    if (!shortDescription || shortDescription.length > 260) {
      fieldErrors.shortDescription =
        "Short description is required (max 260 characters).";
    }
    if (!Number.isFinite(price) || price < 0) {
      fieldErrors.price = "Price must be a valid non-negative number.";
    }
    if (!Number.isFinite(originalPrice) || originalPrice < 0) {
      fieldErrors.originalPrice =
        "Original price must be a valid non-negative number.";
    }
    if (!category) {
      fieldErrors.category = `Category must be one of: ${PRODUCT_CATEGORIES.join(", ")}.`;
    }
    if (!subCategory) {
      fieldErrors.subCategory = "Subcategory is required.";
    }
    if (!brand) {
      fieldErrors.brand = "Brand is required.";
    }
    if (!sku) {
      fieldErrors.sku = "SKU is required.";
    }
    if (!Number.isInteger(stock) || stock < 0) {
      fieldErrors.stock = "Stock must be a non-negative integer.";
    }
    if (invalidUrls.length > 0) {
      fieldErrors.images = `Invalid image URL(s): ${invalidUrls[0]}`;
    } else if (images.length === 0) {
      fieldErrors.images = "At least one valid image URL is required.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { error: "Validation failed.", fieldErrors },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await Product.findOne({
      $or: [{ slug }, { sku }],
    })
      .select("slug sku")
      .lean();

    if (existing) {
      return NextResponse.json(
        {
          error:
            existing.slug === slug
              ? "A product with this slug already exists."
              : "A product with this SKU already exists.",
        },
        { status: 409 }
      );
    }

    const created = await Product.create({
      name,
      slug,
      description,
      shortDescription,
      price,
      originalPrice,
      category,
      subCategory,
      brand,
      images,
      stock,
      sku,
      rating: 0,
      numReviews: 0,
      featured,
      isActive,
      specifications,
    });

    const dto = serializeProduct(
      created.toObject() as IProduct & { _id: mongoose.Types.ObjectId }
    );

    revalidatePath("/");
    revalidateTag("featured-products", { expire: 0 });
    revalidatePath("/products");
    revalidatePath("/categories");
    revalidatePath("/admin");
    revalidatePath("/admin/products");

    return NextResponse.json(
      {
        message: "Product created successfully.",
        product: dto,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "Failed to create product." },
      { status: 500 }
    );
  }
}
