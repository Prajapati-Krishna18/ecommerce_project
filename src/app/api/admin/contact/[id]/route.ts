import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import {
  ContactServiceError,
  getAdminContactInquiryById,
  updateAdminContactInquiry,
} from "@/lib/contact-service";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "Invalid inquiry ID." },
        { status: 400 }
      );
    }

    const inquiry = await getAdminContactInquiryById(id);

    if (!inquiry) {
      return NextResponse.json(
        { error: "Contact inquiry not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ inquiry }, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/contact/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to load contact inquiry details." },
      { status: 500 }
    );
  }
}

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

    const inquiry = await updateAdminContactInquiry(id, {
      status: body.status,
      adminNotes: body.adminNotes,
    });

    return NextResponse.json({ inquiry }, { status: 200 });
  } catch (error) {
    if (error instanceof ContactServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("PATCH /api/admin/contact/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update contact inquiry." },
      { status: 500 }
    );
  }
}
