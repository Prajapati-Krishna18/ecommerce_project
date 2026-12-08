import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import StoreFooter from "@/components/store/store-footer";
import StoreHeader from "@/components/store/store-header";
import StoreHydration from "@/components/store/store-hydration";
import { requireUser } from "@/lib/auth-helpers";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function AccountAuthGate({ children }: { children: ReactNode }) {
  await requireUser("/account");
  return <>{children}</>;
}

export default function AccountLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#18181B]">
      <Suspense fallback={null}>
        <StoreHydration />
      </Suspense>
      <StoreHeader />
      <div className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-5 py-20 text-center text-sm text-[#71717A]">
              Verifying account session...
            </div>
          }
        >
          <AccountAuthGate>{children}</AccountAuthGate>
        </Suspense>
      </div>
      <StoreFooter />
    </div>
  );
}
