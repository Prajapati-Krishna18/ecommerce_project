import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-helpers";

export async function GET() {
  const result = await requireApiUser();
  if (result.response) {
    return result.response;
  }

  return NextResponse.json({
    user: result.user,
  });
}
