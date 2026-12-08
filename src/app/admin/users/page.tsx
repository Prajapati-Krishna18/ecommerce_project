import { Suspense } from "react";
import { connection } from "next/server";
import { queryAdminUsers } from "@/app/api/admin/users/route";
import AdminUsersClient from "@/components/admin/admin-users-client";
import { requireAdmin } from "@/lib/auth-helpers";

async function AdminUsersLoader() {
  await connection();
  const admin = await requireAdmin("/admin/users");
  const initialData = await queryAdminUsers({ page: 1, limit: 15 });

  return <AdminUsersClient initialData={initialData} currentAdminId={admin.id} />;
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="h-72 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
      }
    >
      <AdminUsersLoader />
    </Suspense>
  );
}
