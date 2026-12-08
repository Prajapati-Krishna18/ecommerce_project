import { connection } from "next/server";
import AdminContactClient from "@/components/admin/admin-contact-client";
import { requireAdmin } from "@/lib/auth-helpers";
import { getAdminContactInquiries } from "@/lib/contact-service";

export default async function AdminContactPage() {
  await connection();
  await requireAdmin("/admin/contact");
  const initialData = await getAdminContactInquiries({ page: 1, limit: 12 });

  return <AdminContactClient initialData={initialData} />;
}
