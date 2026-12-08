import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import { getAdminReviews } from "@/lib/reviews-service";

export async function GET(request: Request) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? "";
    const productId = searchParams.get("productId") ?? "";
    const status = searchParams.get("status") ?? "ALL";
    const ratingParam = searchParams.get("rating");
    const rating =
      ratingParam && ratingParam !== "ALL" ? Number(ratingParam) : undefined;
    const page = Number(searchParams.get("page") ?? 1);
    const limit = Number(searchParams.get("limit") ?? 12);

    const data = await getAdminReviews({
      search,
      productId,
      status,
      rating: Number.isFinite(rating) ? rating : undefined,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 12,
    });

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/reviews error:", error);
    return NextResponse.json(
      { error: "Unable to load reviews for moderation." },
      { status: 500 }
    );
  }
}
