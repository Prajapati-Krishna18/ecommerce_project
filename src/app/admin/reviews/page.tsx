import { connection } from "next/server";
import AdminReviewsClient from "@/components/admin/admin-reviews-client";
import { requireAdmin } from "@/lib/auth-helpers";
import { getAdminReviews } from "@/lib/reviews-service";

export default async function AdminReviewsPage() {
  await connection();
  await requireAdmin("/admin/reviews");
  const initialData = await getAdminReviews({ page: 1, limit: 12 });

  return <AdminReviewsClient initialData={initialData} />;
}
