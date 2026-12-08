import { Suspense } from "react";
import { connection } from "next/server";
import { OrdersSkeleton } from "@/components/store/store-skeletons";
import { requireUser } from "@/lib/auth-helpers";
import { getUserNotifications } from "@/lib/notifications-service";
import NotificationsClient from "./notifications-client";

async function NotificationsContent() {
  await connection();
  const user = await requireUser("/notifications");
  const initialData = await getUserNotifications(user.id, {
    filter: "all",
    page: 1,
    limit: 20,
  });

  return <NotificationsClient initialData={initialData} />;
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <NotificationsContent />
    </Suspense>
  );
}
