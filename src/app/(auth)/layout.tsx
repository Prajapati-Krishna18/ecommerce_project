import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import StoreHydration from "@/components/store/store-hydration";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <StoreHydration />
      </Suspense>
      {children}
    </>
  );
}
