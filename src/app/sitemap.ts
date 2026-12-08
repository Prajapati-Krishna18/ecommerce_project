import type { MetadataRoute } from "next";
import { categoriesData } from "@/lib/data/categories";
import { connectDB } from "@/lib/mongodb";
import Product from "@/models/Product";

function getSiteOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = getSiteOrigin();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${origin}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${origin}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${origin}/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${origin}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${origin}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${origin}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categoriesData.flatMap((cat) => [
    {
      url: `${origin}/categories/${cat.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    ...cat.subCategories.map((sub) => ({
      url: `${origin}/categories/${cat.slug}/${sub.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ]);

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    await connectDB();
    const activeProducts = await Product.find({ isActive: true })
      .select("_id updatedAt")
      .sort({ updatedAt: -1 })
      .limit(500)
      .lean();

    productRoutes = activeProducts.map((prod) => ({
      url: `${origin}/products/${prod._id.toString()}`,
      lastModified: prod.updatedAt ? new Date(prod.updatedAt) : now,
      changeFrequency: "daily",
      priority: 0.8,
    }));
  } catch {
    productRoutes = [];
  }

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
