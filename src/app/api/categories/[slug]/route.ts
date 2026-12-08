import { NextResponse } from "next/server";
import { getCategoryBySlug } from "@/lib/data/categories";
import {
  parseProductSearchParams,
  queryProductsFromDB,
} from "@/lib/products-service";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { slug } = await params;
    const category = getCategoryBySlug(slug);

    if (!category) {
      return NextResponse.json(
        { error: "Category not found." },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const { filters, error } = parseProductSearchParams(searchParams);

    if (error || !filters) {
      return NextResponse.json(
        { error: error ?? "Invalid query parameters." },
        { status: 400 }
      );
    }

    const result = await queryProductsFromDB({
      ...filters,
      category: category.slug,
    });

    return NextResponse.json(
      {
        category,
        ...result,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/categories/[slug] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch category products." },
      { status: 500 }
    );
  }
}
