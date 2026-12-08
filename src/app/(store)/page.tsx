import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { queryProductsFromDB, type ProductDTO } from "@/lib/products-service";
import { ProductCardSkeleton } from "@/components/store/store-skeletons";
import {
  HeroSection,
  CategorySection,
  FeaturedProductsGrid,
  PromoSection,
  BenefitsSection,
} from "../../components/store/home-section";

export const metadata: Metadata = {
  title: "NOVA Store | Everyday Essentials, Electronics & Fashion",
  description:
    "Discover curated electronics, fashion, footwear, accessories, and home & living essentials at NOVA Store with Cash on Delivery.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "NOVA Store | Everyday Essentials, Electronics & Fashion",
    description:
      "Shop verified everyday tech, footwear, accessories, and home essentials at NOVA Store.",
    type: "website",
    url: "/",
  },
};

async function getCachedFeaturedProducts(): Promise<ProductDTO[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("featured-products");

  try {
    const result = await queryProductsFromDB({
      limit: 4,
      sort: "featured",
    });
    return result.products;
  } catch (error) {
    console.error("Failed to load featured products:", error);
    return [];
  }
}

async function FeaturedProductsLoader() {
  const products = await getCachedFeaturedProducts();
  return <FeaturedProductsGrid products={products} />;
}

export default function HomePage() {
  return (
    <main className="flex-1 bg-white">
      <HeroSection />
      <CategorySection />
      <Suspense
        fallback={
          <section className="border-y border-[#E4E4E7] bg-[#F8F8F8] py-20">
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-5 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
              {[1, 2, 3, 4].map((item) => (
                <ProductCardSkeleton key={item} />
              ))}
            </div>
          </section>
        }
      >
        <FeaturedProductsLoader />
      </Suspense>
      <PromoSection />
      <BenefitsSection />
    </main>
  );
}
