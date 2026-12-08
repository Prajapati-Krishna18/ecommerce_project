import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import {
  getUserOrderByIdOrNumber,
  OrderServiceError,
  transitionUserOrderStatus,
} from "@/lib/orders-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const { id } = await params;
    const order = await getUserOrderByIdOrNumber(authResult.user.id, id);

    if (!order) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to fetch order details." },
      { status: 500 }
    );
  }
}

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

    if (typeof body.orderStatus === "string") {
      return NextResponse.json(
        {
          error:
            "Customers cannot manually set order status. Use supported cancel or return actions.",
        },
        { status: 403 }
      );
    }

    const action = body.action;
    if (action !== "CANCEL" && action !== "REQUEST_RETURN") {
      return NextResponse.json(
        { error: "Unsupported action. Allowed actions: CANCEL, REQUEST_RETURN." },
        { status: 400 }
      );
    }

    const reason = typeof body.reason === "string" ? body.reason : "";
    const order = await transitionUserOrderStatus(
      authResult.user.id,
      id,
      action,
      reason
    );

    return NextResponse.json({ order }, { status: 200 });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update order." },
      { status: 500 }
    );
  }
}
