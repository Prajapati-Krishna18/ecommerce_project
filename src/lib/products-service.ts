import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import Product, { type IProduct } from "@/models/Product";
import {
  LOW_STOCK_THRESHOLD,
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from "@/lib/product-constants";

export { LOW_STOCK_THRESHOLD };
import {
  categoriesData,
  getCategoryBySlug,
  normalizeCategorySlug,
  type CategoryInfo,
} from "@/lib/data/categories";

export type ProductSortOption =
  | "featured"
  | "newest"
  | "low"
  | "high"
  | "rating"
  | "name_asc"
  | "stock_asc";

export type ProductAvailabilityFilter =
  | "all"
  | "in_stock"
  | "low_stock"
  | "out_of_stock"
  | "active"
  | "inactive";

export type ProductDTO = {
  id: string;
  name: string;
  slug: string;
  description: string;
  shortDescription: string;
  price: number;
  originalPrice: number;
  category: ProductCategory;
  categorySlug: string;
  subCategory: string;
  subCategorySlug: string;
  brand: string;
  images: string[];
  stock: number;
  sku: string;
  rating: number;
  numReviews: number;
  featured: boolean;
  isActive: boolean;
  specifications: Record<string, string>;
  colors: string[];
  sizes: string[];
  features: string[];
  createdAt: string;
  updatedAt: string;
};

export type ProductQueryFilters = {
  search?: string;
  category?: string;
  subCategory?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  availability?: ProductAvailabilityFilter;
  featuredOnly?: boolean;
  sort?: ProductSortOption;
  page?: number;
  limit?: number;
  includeInactive?: boolean;
};

export type PaginatedProductsResult = {
  products: ProductDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  limit: number;
};

export type CategoryWithCount = CategoryInfo & {
  productCount: number;
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitSpecList(raw: string | undefined, separator: string): string[] {
  if (!raw) return [];
  return raw
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getCategorySlugFromName(categoryName: string): string {
  const match = categoriesData.find(
    (c) => c.name.toLowerCase() === categoryName.trim().toLowerCase()
  );
  return match?.slug ?? normalizeCategorySlug(categoryName);
}

function getSubCategorySlug(categorySlug: string, subCategory: string): string {
  const cat = getCategoryBySlug(categorySlug);
  if (cat) {
    const sub = cat.subCategories.find(
      (s) =>
        s.name.toLowerCase() === subCategory.trim().toLowerCase() ||
        s.slug === subCategory.trim().toLowerCase()
    );
    if (sub) return sub.slug;
  }
  return subCategory.trim().toLowerCase().replace(/\s+/g, "-");
}

export function resolveCategoryName(
  input: string
): ProductCategory | undefined {
  const normalized = normalizeCategorySlug(input);
  const bySlug = categoriesData.find((item) => item.slug === normalized);
  if (bySlug) return bySlug.name;

  return PRODUCT_CATEGORIES.find(
    (cat) => cat.toLowerCase() === input.trim().toLowerCase()
  );
}

export function resolveSubCategoryName(
  subInput: string,
  categoryName?: ProductCategory
): string {
  const cleaned = subInput.trim().toLowerCase();
  const pool = categoryName
    ? categoriesData.filter((c) => c.name === categoryName)
    : categoriesData;

  for (const cat of pool) {
    const match = cat.subCategories.find(
      (s) => s.slug === cleaned || s.name.toLowerCase() === cleaned
    );
    if (match) return match.name;
  }
  return subInput.trim();
}

export function serializeProduct(
  doc: IProduct & { _id: mongoose.Types.ObjectId | string }
): ProductDTO {
  const rawSpecs = doc.specifications as unknown;
  const specifications: Record<string, string> =
    rawSpecs instanceof Map
      ? Object.fromEntries(rawSpecs.entries())
      : rawSpecs && typeof rawSpecs === "object"
        ? { ...(rawSpecs as Record<string, string>) }
        : {};

  const categorySlug = getCategorySlugFromName(doc.category);
  const subCategorySlug = getSubCategorySlug(categorySlug, doc.subCategory);

  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    shortDescription: doc.shortDescription,
    price: doc.price,
    originalPrice: doc.originalPrice,
    category: doc.category,
    categorySlug,
    subCategory: doc.subCategory,
    subCategorySlug,
    brand: doc.brand,
    images: Array.isArray(doc.images) ? doc.images : [],
    stock: doc.stock,
    sku: doc.sku,
    rating: doc.rating ?? 0,
    numReviews: doc.numReviews ?? 0,
    featured: Boolean(doc.featured),
    isActive: doc.isActive !== false,
    specifications,
    colors: splitSpecList(specifications.Colors, ","),
    sizes: splitSpecList(specifications.Options, ","),
    features: splitSpecList(specifications.Highlights, "|"),
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt ?? ""),
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : String(doc.updatedAt ?? ""),
  };
}

const SORT_ALIASES: Record<string, ProductSortOption> = {
  featured: "featured",
  newest: "newest",
  low: "low",
  price_asc: "low",
  "price-asc": "low",
  high: "high",
  price_desc: "high",
  "price-desc": "high",
  rating: "rating",
  name_asc: "name_asc",
  stock_asc: "stock_asc",
};

const AVAILABILITY_VALUES = new Set<ProductAvailabilityFilter>([
  "all",
  "in_stock",
  "low_stock",
  "out_of_stock",
  "active",
  "inactive",
]);

export function parseProductSearchParams(
  params: URLSearchParams | Record<string, string | string[] | undefined>
): { filters?: ProductQueryFilters; error?: string } {
  const getParam = (key: string): string | undefined => {
    if (params instanceof URLSearchParams) {
      const value = params.get(key);
      return value === null ? undefined : value;
    }
    const raw = params[key];
    return Array.isArray(raw) ? raw[0] : raw;
  };

  const search = getParam("search")?.trim() || undefined;
  const category = getParam("category")?.trim() || undefined;
  const subCategory = getParam("subCategory")?.trim() || undefined;
  const brand = getParam("brand")?.trim() || undefined;

  const rawMinPrice = getParam("minPrice")?.trim();
  const rawMaxPrice = getParam("maxPrice")?.trim();
  const rawRating =
    getParam("rating")?.trim() ?? getParam("minRating")?.trim();
  const rawAvailability = getParam("availability")?.trim().toLowerCase();
  const rawFeatured = getParam("featured")?.trim().toLowerCase();
  const rawSort = getParam("sort")?.trim().toLowerCase();
  const rawPage = getParam("page")?.trim();
  const rawLimit = getParam("limit")?.trim();

  let minPrice: number | undefined;
  if (rawMinPrice) {
    const parsed = Number(rawMinPrice);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return { error: "minPrice must be a valid non-negative number." };
    }
    minPrice = parsed;
  }

  let maxPrice: number | undefined;
  if (rawMaxPrice) {
    const parsed = Number(rawMaxPrice);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return { error: "maxPrice must be a valid non-negative number." };
    }
    maxPrice = parsed;
  }

  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    return { error: "minPrice cannot be greater than maxPrice." };
  }

  let minRating: number | undefined;
  if (rawRating) {
    const parsed = Number(rawRating);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 5) {
      return { error: "rating must be a number between 0 and 5." };
    }
    minRating = parsed;
  }

  let availability: ProductAvailabilityFilter | undefined;
  if (rawAvailability) {
    if (!AVAILABILITY_VALUES.has(rawAvailability as ProductAvailabilityFilter)) {
      return { error: "Invalid availability filter parameter." };
    }
    availability = rawAvailability as ProductAvailabilityFilter;
  }

  let sort: ProductSortOption = "featured";
  if (rawSort) {
    const mapped = SORT_ALIASES[rawSort];
    if (!mapped) {
      return {
        error:
          "Invalid sort parameter. Allowed values: featured, newest, low, high, rating, name_asc, stock_asc.",
      };
    }
    sort = mapped;
  }

  let page = 1;
  if (rawPage) {
    const parsed = Number(rawPage);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return { error: "page must be a positive integer." };
    }
    page = parsed;
  }

  let limit = 6;
  if (rawLimit) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 50) {
      return { error: "limit must be an integer between 1 and 50." };
    }
    limit = parsed;
  }

  return {
    filters: {
      search,
      category,
      subCategory,
      brand,
      minPrice,
      maxPrice,
      minRating,
      availability,
      featuredOnly: rawFeatured === "true",
      sort,
      page,
      limit,
    },
  };
}

export async function queryProductsFromDB(
  filters: ProductQueryFilters = {}
): Promise<PaginatedProductsResult> {
  await connectDB();

  const limit = Math.min(50, Math.max(1, filters.limit ?? 6));
  const requestedPage = Math.max(1, filters.page ?? 1);

  const query: Record<string, unknown> = {};
  if (!filters.includeInactive) {
    query.isActive = true;
  }

  if (filters.featuredOnly) {
    query.featured = true;
  }

  if (filters.availability === "in_stock") {
    query.stock = { $gt: 0 };
  } else if (filters.availability === "low_stock") {
    query.stock = { $gt: 0, $lte: 5 };
  } else if (filters.availability === "out_of_stock") {
    query.stock = 0;
  } else if (filters.availability === "active") {
    query.isActive = true;
  } else if (filters.availability === "inactive") {
    query.isActive = false;
  }

  if (filters.search) {
    const pattern = new RegExp(escapeRegex(filters.search), "i");
    query.$or = [
      { name: pattern },
      { description: pattern },
      { shortDescription: pattern },
      { brand: pattern },
      { subCategory: pattern },
    ];
  }

  let resolvedCategory: ProductCategory | undefined;
  if (filters.category) {
    resolvedCategory = resolveCategoryName(filters.category);
    if (!resolvedCategory) {
      return {
        products: [],
        totalCount: 0,
        currentPage: 1,
        totalPages: 1,
        limit,
      };
    }
    query.category = resolvedCategory;
  }

  if (filters.subCategory) {
    const resolvedSub = resolveSubCategoryName(
      filters.subCategory,
      resolvedCategory
    );
    query.subCategory = new RegExp(`^${escapeRegex(resolvedSub)}$`, "i");
  }

  if (filters.brand) {
    query.brand = new RegExp(`^${escapeRegex(filters.brand)}$`, "i");
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    const priceRange: Record<string, number> = {};
    if (filters.minPrice !== undefined) priceRange.$gte = filters.minPrice;
    if (filters.maxPrice !== undefined) priceRange.$lte = filters.maxPrice;
    query.price = priceRange;
  }

  if (filters.minRating !== undefined && filters.minRating > 0) {
    query.rating = { $gte: filters.minRating };
  }

  const sortOrder: Record<string, 1 | -1> =
    filters.sort === "low"
      ? { price: 1, createdAt: -1 }
      : filters.sort === "high"
        ? { price: -1, createdAt: -1 }
        : filters.sort === "rating"
          ? { rating: -1, numReviews: -1, createdAt: -1 }
          : filters.sort === "newest"
            ? { createdAt: -1 }
            : filters.sort === "name_asc"
              ? { name: 1 }
              : filters.sort === "stock_asc"
                ? { stock: 1, createdAt: -1 }
                : { featured: -1, createdAt: -1 };

  const totalCount = await Product.countDocuments(query);
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const currentPage = Math.min(requestedPage, totalPages);
  const skip = (currentPage - 1) * limit;

  const docs = await Product.find(query)
    .sort(sortOrder)
    .skip(skip)
    .limit(limit)
    .lean();

  return {
    products: docs.map((doc) =>
      serializeProduct(doc as IProduct & { _id: mongoose.Types.ObjectId })
    ),
    totalCount,
    currentPage,
    totalPages,
    limit,
  };
}

export async function getProductByIdOrSlugFromDB(
  idOrSlug: string
): Promise<ProductDTO | null> {
  await connectDB();

  const trimmed = idOrSlug.trim();
  if (!trimmed) return null;

  const filter = mongoose.isValidObjectId(trimmed)
    ? { _id: trimmed, isActive: true }
    : { slug: trimmed.toLowerCase(), isActive: true };

  const doc = await Product.findOne(filter).lean();
  if (!doc) return null;

  return serializeProduct(doc as IProduct & { _id: mongoose.Types.ObjectId });
}

export async function getRelatedProductsFromDB(
  product: ProductDTO,
  limit = 4
): Promise<ProductDTO[]> {
  await connectDB();

  const excludeId = mongoose.isValidObjectId(product.id)
    ? new mongoose.Types.ObjectId(product.id)
    : undefined;

  const sameCatQuery: Record<string, unknown> = {
    isActive: true,
    category: product.category,
  };
  if (excludeId) {
    sameCatQuery._id = { $ne: excludeId };
  }

  const sameCategoryDocs = await Product.find(sameCatQuery)
    .sort({ featured: -1, createdAt: -1 })
    .limit(limit)
    .lean();

  const results = sameCategoryDocs.map((doc) =>
    serializeProduct(doc as IProduct & { _id: mongoose.Types.ObjectId })
  );

  if (results.length < limit) {
    const existingIds = [
      ...(excludeId ? [excludeId] : []),
      ...sameCategoryDocs.map((d) => d._id),
    ];
    const fallbackDocs = await Product.find({
      isActive: true,
      _id: { $nin: existingIds },
    })
      .sort({ featured: -1, createdAt: -1 })
      .limit(limit - results.length)
      .lean();

    for (const doc of fallbackDocs) {
      results.push(
        serializeProduct(doc as IProduct & { _id: mongoose.Types.ObjectId })
      );
    }
  }

  return results;
}

export async function getCategoriesWithCountsFromDB(): Promise<
  CategoryWithCount[]
> {
  await connectDB();

  const aggregated = await Product.aggregate<{ _id: string; count: number }>([
    { $match: { isActive: true } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  const countsMap = new Map<string, number>();
  for (const row of aggregated) {
    if (row._id) {
      countsMap.set(row._id, row.count);
    }
  }

  return categoriesData.map((category) => ({
    ...category,
    productCount: countsMap.get(category.name) ?? 0,
  }));
}

export async function getAllBrandsFromDB(): Promise<string[]> {
  await connectDB();
  const brands = await Product.distinct("brand", { isActive: true });
  return brands
    .filter((b): b is string => typeof b === "string" && b.trim().length > 0)
    .sort((a, b) => a.localeCompare(b));
}

export async function getProductByIdForAdminFromDB(
  id: string
): Promise<ProductDTO | null> {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await Product.findById(id).lean();
  if (!doc) return null;
  return serializeProduct(doc as IProduct & { _id: mongoose.Types.ObjectId });
}

export type AdminProductStats = {
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
};

export async function getAdminProductStats(): Promise<AdminProductStats> {
  await connectDB();

  const [totalProducts, activeProducts, lowStockProducts, outOfStockProducts] =
    await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({
        stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD },
      }),
      Product.countDocuments({ stock: 0 }),
    ]);

  return {
    totalProducts,
    activeProducts,
    lowStockProducts,
    outOfStockProducts,
  };
}
