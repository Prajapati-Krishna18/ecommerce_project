import { connection } from "next/server";
import AdminOrdersClient from "@/components/admin/admin-orders-client";
import { requireAdmin } from "@/lib/auth-helpers";
import { getAdminOrders } from "@/lib/orders-service";

export default async function AdminOrdersPage() {
  await connection();
  await requireAdmin("/admin/orders");
  const initialData = await getAdminOrders({ page: 1, limit: 12 });

  return <AdminOrdersClient initialData={initialData} />;
}
