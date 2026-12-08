import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import {
  createCodOrderForUser,
  getUserOrders,
  OrderServiceError,
} from "@/lib/orders-service";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rate-limit";

export async function GET(request: Request) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") ?? "ALL";
    const search = searchParams.get("search") ?? "";
    const page = Number(searchParams.get("page") ?? 1);
    const limit = Number(searchParams.get("limit") ?? 10);

    const data = await getUserOrders(authResult.user.id, {
      status,
      search,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 10,
    });

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Unable to load your orders." },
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

    const rate = checkRateLimit({
      key: `order:${authResult.user.id}`,
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(
        rate.retryAfterSeconds,
        "Too many order requests. Please wait a moment before retrying."
      );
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

    const shippingRaw =
      body.shippingAddress && typeof body.shippingAddress === "object"
        ? (body.shippingAddress as Record<string, unknown>)
        : {};

    const result = await createCodOrderForUser(authResult.user.id, {
      shippingAddress: {
        fullName:
          typeof shippingRaw.fullName === "string"
            ? shippingRaw.fullName
            : typeof body.fullName === "string"
              ? body.fullName
              : "",
        customerEmail:
          typeof shippingRaw.customerEmail === "string"
            ? shippingRaw.customerEmail
            : typeof body.customerEmail === "string"
              ? body.customerEmail
              : "",
        phone:
          typeof shippingRaw.phone === "string"
            ? shippingRaw.phone
            : typeof body.phone === "string"
              ? body.phone
              : "",
        street:
          typeof shippingRaw.street === "string"
            ? shippingRaw.street
            : typeof body.street === "string"
              ? body.street
              : "",
        city:
          typeof shippingRaw.city === "string"
            ? shippingRaw.city
            : typeof body.city === "string"
              ? body.city
              : "",
        state:
          typeof shippingRaw.state === "string"
            ? shippingRaw.state
            : typeof body.state === "string"
              ? body.state
              : "",
        postalCode:
          typeof shippingRaw.postalCode === "string"
            ? shippingRaw.postalCode
            : typeof body.postalCode === "string"
              ? body.postalCode
              : "",
        country:
          typeof shippingRaw.country === "string"
            ? shippingRaw.country
            : typeof body.country === "string"
              ? body.country
              : "India",
        deliveryInstructions:
          typeof body.deliveryInstructions === "string"
            ? body.deliveryInstructions
            : typeof shippingRaw.deliveryInstructions === "string"
              ? shippingRaw.deliveryInstructions
              : "",
      },
      paymentMethod: body.paymentMethod,
      idempotencyKey: body.idempotencyKey,
      saveAddress: Boolean(body.saveAddress),
    });

    return NextResponse.json(
      {
        order: result.order,
        duplicate: result.duplicate,
        transactionMode: result.transactionMode,
      },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return NextResponse.json(
        {
          error: error.message,
          fieldErrors: error.fieldErrors,
        },
        { status: error.statusCode }
      );
    }

    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Unable to place your order. Please try again." },
      { status: 500 }
    );
  }
}
