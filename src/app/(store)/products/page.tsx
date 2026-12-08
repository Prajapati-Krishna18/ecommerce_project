import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import ProductsListingClient from "./products-listing-client";
import { ProductsListingSkeleton } from "@/components/store/store-skeletons";
import {
  getAllBrandsFromDB,
  parseProductSearchParams,
  queryProductsFromDB,
} from "@/lib/products-service";

type ProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const metadata: Metadata = {
  title: "Shop All Products",
  description:
    "Browse electronics, footwear, watches, lifestyle accessories, and home essentials at NOVA Store.",
  alternates: { canonical: "/products" },
  openGraph: {
    title: "Shop All Products | NOVA Store",
    description:
      "Filter and explore curated products at NOVA Store with Cash on Delivery.",
    url: "/products",
  },
};

async function ProductsPageContent({ searchParams }: ProductsPageProps) {
  await connection();
  const resolvedParams = await searchParams;
  const { filters } = parseProductSearchParams(resolvedParams);

  const [initialData, brands] = await Promise.all([
    queryProductsFromDB(filters ?? { page: 1, limit: 6, sort: "featured" }),
    getAllBrandsFromDB(),
  ]);

  return <ProductsListingClient initialData={initialData} brands={brands} />;
}

export default function ProductsPage({ searchParams }: ProductsPageProps){
  return (
    <Suspense fallback={<ProductsListingSkeleton />}>
      <ProductsPageContent searchParams={searchParams} />
    </Suspense>
  );
}
