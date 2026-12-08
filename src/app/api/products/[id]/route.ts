import mongoose from "mongoose";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, requireApiAdmin } from "@/lib/auth-helpers";
import { validateImageUrls } from "@/lib/image-utils";
import { connectDB } from "@/lib/mongodb";
import { resolveCategoryName, serializeProduct } from "@/lib/products-service";
import Product, { PRODUCT_CATEGORIES, type IProduct } from "@/models/Product";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const doc = await Product.findById(id).lean();
    if (!doc) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    if (!doc.isActive) {
      const currentUser = await getCurrentUser();
      if (currentUser?.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Product not found." },
          { status: 404 }
        );
      }
    }

    return NextResponse.json(
      {
        product: serializeProduct(
          doc as IProduct & { _id: mongoose.Types.ObjectId }
        ),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch product." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid update payload." },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    const fieldErrors: Record<string, string> = {};

    if ("name" in body) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name || name.length > 160) {
        fieldErrors.name = "Product name must be 1–160 characters.";
      } else {
        updates.name = name;
      }
    }

    if ("slug" in body) {
      const slug =
        typeof body.slug === "string"
          ? body.slug
              .toLowerCase()
              .trim()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-+|-+$/g, "")
          : "";
      if (!slug) {
        fieldErrors.slug = "Slug cannot be empty.";
      } else {
        updates.slug = slug;
      }
    }

    if ("description" in body) {
      const description =
        typeof body.description === "string" ? body.description.trim() : "";
      if (!description) {
        fieldErrors.description = "Description cannot be empty.";
      } else {
        updates.description = description;
      }
    }

    if ("shortDescription" in body) {
      const shortDescription =
        typeof body.shortDescription === "string"
          ? body.shortDescription.trim()
          : "";
      if (!shortDescription || shortDescription.length > 260) {
        fieldErrors.shortDescription =
          "Short description must be 1–260 characters.";
      } else {
        updates.shortDescription = shortDescription;
      }
    }

    if ("price" in body) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        fieldErrors.price = "Price must be a valid non-negative number.";
      } else {
        updates.price = price;
      }
    }

    if ("originalPrice" in body) {
      const originalPrice = Number(body.originalPrice);
      if (!Number.isFinite(originalPrice) || originalPrice < 0) {
        fieldErrors.originalPrice =
          "Original price must be a valid non-negative number.";
      } else {
        updates.originalPrice = originalPrice;
      }
    }

    if ("category" in body) {
      const rawCat =
        typeof body.category === "string" ? body.category.trim() : "";
      const category = resolveCategoryName(rawCat);
      if (!category) {
        fieldErrors.category = `Category must be one of: ${PRODUCT_CATEGORIES.join(", ")}.`;
      } else {
        updates.category = category;
      }
    }

    if ("subCategory" in body) {
      const subCategory =
        typeof body.subCategory === "string" ? body.subCategory.trim() : "";
      if (!subCategory) {
        fieldErrors.subCategory = "Subcategory cannot be empty.";
      } else {
        updates.subCategory = subCategory;
      }
    }

    if ("brand" in body) {
      const brand = typeof body.brand === "string" ? body.brand.trim() : "";
      if (!brand) {
        fieldErrors.brand = "Brand cannot be empty.";
      } else {
        updates.brand = brand;
      }
    }

    if ("sku" in body) {
      const sku =
        typeof body.sku === "string" ? body.sku.trim().toUpperCase() : "";
      if (!sku) {
        fieldErrors.sku = "SKU cannot be empty.";
      } else {
        updates.sku = sku;
      }
    }

    if ("stock" in body) {
      const stock = Number(body.stock);
      if (!Number.isInteger(stock) || stock < 0) {
        fieldErrors.stock = "Stock must be a non-negative integer.";
      } else {
        updates.stock = stock;
      }
    }

    if ("images" in body) {
      const rawImages = Array.isArray(body.images)
        ? body.images.filter((img): img is string => typeof img === "string")
        : [];
      const { validUrls: images, invalidUrls } = validateImageUrls(rawImages);
      if (invalidUrls.length > 0) {
        fieldErrors.images = `Invalid image URL(s): ${invalidUrls[0]}`;
      } else if (images.length === 0) {
        fieldErrors.images = "At least one valid image URL is required.";
      } else {
        updates.images = images;
      }
    }

    if ("featured" in body) {
      updates.featured = Boolean(body.featured);
    }

    if ("isActive" in body) {
      updates.isActive = Boolean(body.isActive);
    }

    if ("specifications" in body) {
      if (
        !body.specifications ||
        typeof body.specifications !== "object" ||
        Array.isArray(body.specifications)
      ) {
        fieldErrors.specifications =
          "Specifications must be a key-value object.";
      } else {
        const specs: Record<string, string> = {};
        for (const [k, v] of Object.entries(
          body.specifications as Record<string, unknown>
        )) {
          if (typeof v === "string" && k.trim()) {
            specs[k.trim()] = v.trim();
          }
        }
        updates.specifications = specs;
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { error: "Validation failed.", fieldErrors },
        { status: 400 }
      );
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 }
      );
    }

    await connectDB();

    if (updates.slug || updates.sku) {
      const conflictChecks: Record<string, unknown>[] = [];
      if (updates.slug) conflictChecks.push({ slug: updates.slug });
      if (updates.sku) conflictChecks.push({ sku: updates.sku });

      const conflict = await Product.findOne({
        _id: { $ne: id },
        $or: conflictChecks,
      })
        .select("slug sku")
        .lean();

      if (conflict) {
        return NextResponse.json(
          { error: "Another product already uses this slug or SKU." },
          { status: 409 }
        );
      }
    }

    const updated = await Product.findByIdAndUpdate(
      id,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidateTag("featured-products", { expire: 0 });
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);
    revalidatePath("/categories");
    revalidatePath("/admin");
    revalidatePath("/admin/products");

    return NextResponse.json(
      {
        message: "Product updated successfully.",
        product: serializeProduct(
          updated as IProduct & { _id: mongoose.Types.ObjectId }
        ),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const deleted = await Product.findByIdAndDelete(id).select("_id").lean();
    if (!deleted) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidateTag("featured-products", { expire: 0 });
    revalidatePath("/products");
    revalidatePath(`/products/${id}`);
    revalidatePath("/categories");
    revalidatePath("/admin");
    revalidatePath("/admin/products");

    return NextResponse.json(
      {
        message: "Product deleted successfully.",
        id: deleted._id.toString(),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 }
    );
  }
}
