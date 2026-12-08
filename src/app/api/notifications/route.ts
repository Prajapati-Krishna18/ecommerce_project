import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import { getUserNotifications } from "@/lib/notifications-service";

export async function GET(request: Request) {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    const filterParam = searchParams.get("filter");
    const filter = filterParam === "unread" ? "unread" : "all";
    const page = Number(searchParams.get("page") ?? 1);
    const limit = Number(searchParams.get("limit") ?? 20);

    const data = await getUserNotifications(authResult.user.id, {
      filter,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 20,
    });

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json(
      { error: "Unable to load notifications." },
      { status: 500 }
    );
  }
}
