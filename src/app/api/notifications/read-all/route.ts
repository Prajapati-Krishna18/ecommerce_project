import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";
import { markAllNotificationsRead } from "@/lib/notifications-service";

export async function PATCH() {
  try {
    const authResult = await requireApiUser();
    if (authResult.response) {
      return authResult.response;
    }

    const result = await markAllNotificationsRead(authResult.user.id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("PATCH /api/notifications/read-all error:", error);
    return NextResponse.json(
      { error: "Unable to mark notifications as read." },
      { status: 500 }
    );
  }
}
