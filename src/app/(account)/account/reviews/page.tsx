import { Suspense } from "react";
import { connection } from "next/server";
import { OrdersSkeleton } from "@/components/store/store-skeletons";
import { requireUser } from "@/lib/auth-helpers";
import { getCustomerReviews } from "@/lib/reviews-service";
import AccountReviewsClient from "./account-reviews-client";

async function AccountReviewsContent() {
  await connection();
  const user = await requireUser("/account/reviews");
  const initialReviews = await getCustomerReviews(user.id);

  return <AccountReviewsClient initialReviews={initialReviews} />;
}

export default function AccountReviewsPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <AccountReviewsContent />
    </Suspense>
  );
}
