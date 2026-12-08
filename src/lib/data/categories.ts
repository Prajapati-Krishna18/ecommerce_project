import { products, type Product } from "./products";

export type SubCategoryInfo = {
  name: string;
  slug: string;
  description: string;
};

export type CategoryInfo = {
  name: "Electronics" | "Fashion" | "Home & Living" | "Accessories";
  slug: "electronics" | "fashion" | "home-living" | "accessories";
  description: string;
  image: string;
  subCategories: SubCategoryInfo[];
};

export const categoriesData: CategoryInfo[] = [
  {
    name: "Electronics",
    slug: "electronics",
    description:
      "Thoughtfully engineered audio, wearables, cameras, and workspace essentials built for daily performance.",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1200&q=85",
    subCategories: [
      {
        name: "Audio",
        slug: "audio",
        description: "Wireless headphones and acoustic gear for clear listening.",
      },
      {
        name: "Wearables",
        slug: "wearables",
        description: "Smartwatches and fitness trackers for everyday health.",
      },
      {
        name: "Cameras",
        slug: "cameras",
        description: "Compact mirrorless cameras for travel and creators.",
      },
      {
        name: "Laptops",
        slug: "laptops",
        description: "Wireless keyboards and productivity accessories.",
      },
      {
        name: "Mobile",
        slug: "mobile",
        description: "Magnetic wireless chargers and smartphone stands.",
      },
    ],
  },
  {
    name: "Fashion",
    slug: "fashion",
    description:
      "Modern silhouettes, everyday footwear, and durable commuter bags tailored for comfort and versatility.",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=85",
    subCategories: [
      {
        name: "Shoes",
        slug: "shoes",
        description: "Running shoes and full-grain leather sneakers.",
      },
      {
        name: "Bags",
        slug: "bags",
        description: "Minimalist commuter backpacks and everyday carry.",
      },
      {
        name: "Clothing",
        slug: "clothing",
        description: "Tailored cotton layers and wardrobe staples.",
      },
    ],
  },
  {
    name: "Home & Living",
    slug: "home-living",
    description:
      "Sculptural ceramic decor and warm architectural lighting designed to bring calm to modern interiors.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200&q=85",
    subCategories: [
      {
        name: "Home Decor",
        slug: "decor",
        description: "Minimalist stoneware vases and sculptural accents.",
      },
      {
        name: "Lighting",
        slug: "lighting",
        description: "Warm dimmable lamps for desks and living spaces.",
      },
    ],
  },
  {
    name: "Accessories",
    slug: "accessories",
    description:
      "Refined watches, polarized eyewear, and slim leather goods crafted for effortless everyday detail.",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200&q=85",
    subCategories: [
      {
        name: "Watches",
        slug: "watches",
        description: "Minimalist stainless-steel and leather timepieces.",
      },
      {
        name: "Eyewear",
        slug: "eyewear",
        description: "Polarized UV400 sunglasses in classic frames.",
      },
      {
        name: "Wallets",
        slug: "wallets",
        description: "Slim full-grain leather cardholders and bifolds.",
      },
    ],
  },
];

const CATEGORY_ALIASES: Record<string, CategoryInfo["slug"]> = {
  home: "home-living",
  "home-living": "home-living",
  "home&living": "home-living",
  electronics: "electronics",
  fashion: "fashion",
  accessories: "accessories",
};

export function normalizeCategorySlug(slug: string): string {
  const cleaned = slug.trim().toLowerCase();
  return CATEGORY_ALIASES[cleaned] ?? cleaned;
}

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  const normalized = normalizeCategorySlug(slug);
  return categoriesData.find((item) => item.slug === normalized);
}

export function getProductsForCategory(
  categorySlug: string,
  subCategorySlug?: string
): Product[] {
  const normalizedCat = normalizeCategorySlug(categorySlug);
  return products.filter((product) => {
    const matchesCategory = product.categorySlug === normalizedCat;
    const matchesSub = subCategorySlug
      ? product.subCategorySlug === subCategorySlug.toLowerCase()
      : true;
    return matchesCategory && matchesSub;
  });
}

export function getAllCategoriesWithCounts() {
  return categoriesData.map((category) => {
    const count = products.filter(
      (product) => product.categorySlug === category.slug
    ).length;

    return {
      ...category,
      productCount: count,
    };
  });
}
