import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import {
  deleteCustomerReview,
  ReviewServiceError,
  updateCustomerReview,
} from "@/lib/reviews-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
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

    const result = await updateCustomerReview(authResult.user.id, id, {
      rating: body.rating,
      title: body.title,
      comment: body.comment,
    });

    return NextResponse.json(result, { status: 200 });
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

    console.error("PATCH /api/reviews/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update review." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const { id } = await params;
    const isAdmin = authResult.user.role === "ADMIN";
    const result = await deleteCustomerReview(authResult.user.id, id, isAdmin);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("DELETE /api/reviews/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to delete review." },
      { status: 500 }
    );
  }
}
