import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";

export async function GET() {
  try {
    const result = await requireApiUser();
    if (result.response) {
      return result.response;
    }

    return NextResponse.json({
      user: result.user,
    });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json(
      { error: "Unable to load authenticated user." },
      { status: 500 }
    );
  }
}
