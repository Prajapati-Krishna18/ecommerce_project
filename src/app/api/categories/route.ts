import { NextResponse } from "next/server";
import { getCategoriesWithCountsFromDB } from "@/lib/products-service";

export async function GET() {
  try {
    const categories = await getCategoriesWithCountsFromDB();
    return NextResponse.json({ categories }, { status: 200 });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories." },
      { status: 500 }
    );
  }
}
