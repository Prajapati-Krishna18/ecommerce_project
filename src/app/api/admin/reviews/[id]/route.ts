import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import {
  moderateAdminReview,
  ReviewServiceError,
} from "@/lib/reviews-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiAdmin();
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

    const action = body.action;
    if (action !== "HIDE" && action !== "RESTORE" && action !== "DELETE") {
      return NextResponse.json(
        { error: "Action must be HIDE, RESTORE, or DELETE." },
        { status: 400 }
      );
    }

    const reason = typeof body.reason === "string" ? body.reason : "";
    const result = await moderateAdminReview(
      authResult.user.id,
      id,
      action,
      reason
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("PATCH /api/admin/reviews/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to moderate review." },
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
    const result = await moderateAdminReview(authResult.user.id, id, "DELETE");
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof ReviewServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("DELETE /api/admin/reviews/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to delete review." },
      { status: 500 }
    );
  }
}
