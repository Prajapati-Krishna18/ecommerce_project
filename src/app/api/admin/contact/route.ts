import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import { getAdminContactInquiries } from "@/lib/contact-service";

export async function GET(request: Request) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? "";
    const status = searchParams.get("status") ?? "ALL";
    const page = Number(searchParams.get("page") ?? 1);
    const limit = Number(searchParams.get("limit") ?? 12);

    const data = await getAdminContactInquiries({
      search,
      status,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 12,
    });

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/contact error:", error);
    return NextResponse.json(
      { error: "Unable to load contact inquiries." },
      { status: 500 }
    );
  }
}
