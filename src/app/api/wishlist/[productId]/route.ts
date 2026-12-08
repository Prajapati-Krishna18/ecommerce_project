import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import { loadServerWishlist } from "@/lib/cart-wishlist-service";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

type RouteContext = {
  params: Promise<{ productId: string }>;
};

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const { productId } = await params;
    if (!mongoose.isValidObjectId(productId)) {
      return NextResponse.json(
        { error: "Invalid product ID." },
        { status: 400 }
      );
    }

    await connectDB();

    await User.findByIdAndUpdate(authResult.user.id, {
      $pull: { wishlist: new mongoose.Types.ObjectId(productId) },
    });

    const wishlist = await loadServerWishlist(authResult.user.id);
    return NextResponse.json(wishlist, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/wishlist/[productId] error:", error);
    return NextResponse.json(
      { error: "Failed to remove item from wishlist." },
      { status: 500 }
    );
  }
}
