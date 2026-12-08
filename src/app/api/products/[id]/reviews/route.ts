import { NextResponse } from "next/server";
import { getCurrentUser, requireApiUser } from "@/lib/auth-helpers";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate-limit";
import {
  createCustomerReview,
  getProductReviewsWithSummary,
  ReviewServiceError,
} from "@/lib/reviews-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const sortParam = searchParams.get("sort");
    const sort =
      sortParam === "highest" || sortParam === "lowest" ? sortParam : "recent";

    const currentUser = await getCurrentUser().catch(() => null);
    const data = await getProductReviewsWithSummary(id, {
      viewerUserId: currentUser?.id,
      sort,
    });

    if (!data) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("GET /api/products/[id]/reviews error:", error);
    return NextResponse.json(
      { error: "Unable to load product reviews." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const rate = checkRateLimit({
      key: `review:${authResult.user.id}`,
      limit: 15,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(
        rate.retryAfterSeconds,
        "Too many review submissions. Please wait a few minutes."
      );
    }

    const { id } = await params;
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

    const result = await createCustomerReview(authResult.user.id, id, {
      rating: body.rating,
      title: body.title,
      comment: body.comment,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return NextResponse.json(
        {
          error: error.message,
          fieldErrors: error.fieldErrors,
        },
        { status: error.statusCode }
      );
    }

    console.error("POST /api/products/[id]/reviews error:", error);
    return NextResponse.json(
      { error: "Unable to submit review." },
      { status: 500 }
    );
  }
}
