import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import { loadServerWishlist } from "@/lib/cart-wishlist-service";
import { connectDB } from "@/lib/mongodb";
import Product from "@/models/Product";
import User from "@/models/User";

export async function GET() {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const wishlist = await loadServerWishlist(authResult.user.id);
    return NextResponse.json(wishlist, { status: 200 });
  } catch (error) {
    console.error("GET /api/wishlist error:", error);
    return NextResponse.json(
      { error: "Failed to load wishlist." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authResult = await requireApiUser();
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

    await connectDB();

    // Batch merge on login
    if (body.mode === "merge") {
      const rawIds = Array.isArray(body.productIds)
        ? body.productIds.filter(
            (id): id is string =>
              typeof id === "string" && mongoose.isValidObjectId(id)
          )
        : [];

      const uniqueIncomingIds = Array.from(new Set(rawIds)).map(
        (id) => new mongoose.Types.ObjectId(id)
      );

      if (uniqueIncomingIds.length > 0) {
        const activeProducts = await Product.find({
          _id: { $in: uniqueIncomingIds },
          isActive: true,
        })
          .select("_id")
          .lean();

        const validObjectIds = activeProducts.map((p) => p._id);
        if (validObjectIds.length > 0) {
          await User.findByIdAndUpdate(authResult.user.id, {
            $addToSet: { wishlist: { $each: validObjectIds } },
          });
        }
      }

      const wishlist = await loadServerWishlist(authResult.user.id);
      return NextResponse.json(wishlist, { status: 200 });
    }

    // Single product add
    const productId =
      typeof body.productId === "string" ? body.productId.trim() : "";

    if (!mongoose.isValidObjectId(productId)) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    })
      .select("_id")
      .lean();

    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    await User.findByIdAndUpdate(authResult.user.id, {
      $addToSet: { wishlist: new mongoose.Types.ObjectId(productId) },
    });

    const wishlist = await loadServerWishlist(authResult.user.id);
    return NextResponse.json(wishlist, { status: 200 });
  } catch (error) {
    console.error("POST /api/wishlist error:", error);
    return NextResponse.json(
      { error: "Failed to update wishlist." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    if (searchParams.get("clear") !== "true") {
      return NextResponse.json(
        { error: "Specify ?clear=true or DELETE /api/wishlist/[productId]." },
        { status: 400 }
      );
    }

    await connectDB();
    await User.findByIdAndUpdate(authResult.user.id, {
      $set: { wishlist: [] },
    });

    return NextResponse.json(
      { productIds: [], products: [] },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE /api/wishlist error:", error);
    return NextResponse.json(
      { error: "Failed to clear wishlist." },
      { status: 500 }
    );
  }
}
