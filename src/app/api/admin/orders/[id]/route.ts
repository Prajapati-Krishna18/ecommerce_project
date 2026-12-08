import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import {
  OrderServiceError,
  updateOrderStatusByAdmin,
} from "@/lib/orders-service";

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
    const body = (await request.json().catch(() => null)) as {
      orderStatus?: unknown;
      reason?: unknown;
    } | null;

    if (!body || typeof body.orderStatus !== "string") {
      return NextResponse.json(
        { error: "orderStatus is required." },
        { status: 400 }
      );
    }

    const reason = typeof body.reason === "string" ? body.reason : "";
    const result = await updateOrderStatusByAdmin(
      id,
      body.orderStatus,
      reason,
      authResult.user.id
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("PATCH /api/admin/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update order status." },
      { status: 500 }
    );
  }
}
