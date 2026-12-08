import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import { categoriesData } from "@/lib/data/categories";
import { connectDB } from "@/lib/mongodb";
import { LOW_STOCK_THRESHOLD } from "@/lib/product-constants";
import Product from "@/models/Product";

export type AdminCategoryStatDTO = {
  name: string;
  slug: string;
  description: string;
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalStockUnits: number;
  subCategories: Array<{
    name: string;
    slug: string;
    productCount: number;
  }>;
};

export async function getAdminCategoriesStats(): Promise<
  AdminCategoryStatDTO[]
> {
  await connectDB();

  const [categoryAgg, subCategoryAgg] = await Promise.all([
    Product.aggregate<{
      _id: string;
      totalProducts: number;
      activeProducts: number;
      lowStockProducts: number;
      outOfStockProducts: number;
      totalStockUnits: number;
    }>([
      {
        $group: {
          _id: "$category",
          totalProducts: { $sum: 1 },
          activeProducts: { $sum: { $cond: ["$isActive", 1, 0] } },
          lowStockProducts: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ["$stock", 0] },
                    { $lte: ["$stock", LOW_STOCK_THRESHOLD] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          outOfStockProducts: {
            $sum: { $cond: [{ $eq: ["$stock", 0] }, 1, 0] },
          },
          totalStockUnits: { $sum: "$stock" },
        },
      },
    ]),
    Product.aggregate<{
      _id: { category: string; subCategory: string };
      count: number;
    }>([
      {
        $group: {
          _id: {
            category: "$category",
            subCategory: "$subCategory",
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const catMap = new Map(categoryAgg.map((row) => [row._id, row]));
  const subMap = new Map<string, number>();
  for (const row of subCategoryAgg) {
    const key = `${row._id.category}::${(row._id.subCategory || "").toLowerCase()}`;
    subMap.set(key, row.count);
  }

  return categoriesData.map((cat) => {
    const stats = catMap.get(cat.name);
    return {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      totalProducts: stats?.totalProducts ?? 0,
      activeProducts: stats?.activeProducts ?? 0,
      lowStockProducts: stats?.lowStockProducts ?? 0,
      outOfStockProducts: stats?.outOfStockProducts ?? 0,
      totalStockUnits: stats?.totalStockUnits ?? 0,
      subCategories: cat.subCategories.map((sub) => ({
        name: sub.name,
        slug: sub.slug,
        productCount:
          subMap.get(`${cat.name}::${sub.name.toLowerCase()}`) ??
          subMap.get(`${cat.name}::${sub.slug.toLowerCase()}`) ??
          0,
      })),
    };
  });
}

export async function GET() {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const categories = await getAdminCategoriesStats();
    return NextResponse.json({ categories }, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/categories error:", error);
    return NextResponse.json(
      { error: "Unable to load categories overview." },
      { status: 500 }
    );
  }
}
