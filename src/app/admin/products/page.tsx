import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";
import {
  getAdminProductStats,
  queryProductsFromDB,
} from "@/lib/products-service";
import AdminProductsClient from "@/components/admin/admin-products-client";

export default async function AdminProductsPage() {
  await requireAdmin("/admin/products");
  await connection();

  const [initialData, initialStats] = await Promise.all([
    queryProductsFromDB({
      includeInactive: true,
      page: 1,
      limit: 8,
      sort: "newest",
    }),
    getAdminProductStats(),
  ]);

  return (
    <AdminProductsClient
      initialData={initialData}
      initialStats={initialStats}
    />
  );
}
