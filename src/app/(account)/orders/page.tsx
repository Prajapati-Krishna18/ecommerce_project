import { Suspense } from "react";
import { connection } from "next/server";
import { OrdersSkeleton } from "@/components/store/store-skeletons";
import { requireUser } from "@/lib/auth-helpers";
import { getUserOrders } from "@/lib/orders-service";
import OrdersClient from "./orders-client";

async function OrdersContent() {
  await connection();
  const user = await requireUser("/orders");
  const initialData = await getUserOrders(user.id, { page: 1, limit: 10 });

  return <OrdersClient initialData={initialData} />;
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersContent />
    </Suspense>
  );
}
