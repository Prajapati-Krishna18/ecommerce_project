import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helpers";
import {
  ContactServiceError,
  submitContactInquiry,
} from "@/lib/contact-service";
import {
  checkRateLimit,
  getClientIpFromHeaders,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const clientIp = getClientIpFromHeaders(request.headers);
    const rate = checkRateLimit({
      key: `contact:${clientIp}`,
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(
        rate.retryAfterSeconds,
        "Too many contact inquiries submitted. Please try again later."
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

    const currentUser = await getCurrentUser().catch(() => null);

    const result = await submitContactInquiry({
      name: body.name ?? body.fullName,
      email: body.email,
      phone: body.phone,
      subject: body.subject,
      message: body.message,
      idempotencyKey: body.idempotencyKey,
      userId: currentUser?.id,
    });

    return NextResponse.json(
      {
        message:
          "Your inquiry has been received by NOVA Store support. Our team will get back to you shortly.",
        inquiry: {
          id: result.inquiry.id,
          subject: result.inquiry.subject,
          status: result.inquiry.status,
          createdAt: result.inquiry.createdAt,
        },
        duplicate: result.duplicate,
      },
      { status: result.duplicate ? 200 : 201 }
    );
  } catch (error) {
    if (error instanceof ContactServiceError) {
      return NextResponse.json(
        {
          error: error.message,
          fieldErrors: error.fieldErrors,
        },
        { status: error.statusCode }
      );
    }

    console.error("POST /api/contact error:", error);
    return NextResponse.json(
      { error: "Unable to submit your inquiry right now. Please try again." },
      { status: 500 }
    );
  }
}
