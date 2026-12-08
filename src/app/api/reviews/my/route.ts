import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import { getCustomerReviews } from "@/lib/reviews-service";

export async function GET() {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const reviews = await getCustomerReviews(authResult.user.id);
    return NextResponse.json({ reviews }, { status: 200 });
  } catch (error) {
    console.error("GET /api/reviews/my error:", error);
    return NextResponse.json(
      { error: "Unable to load your reviews." },
      { status: 500 }
    );
  }
}
