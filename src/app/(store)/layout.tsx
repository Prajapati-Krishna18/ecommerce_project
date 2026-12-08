import { Suspense, type ReactNode } from "react";
import StoreFooter from "@/components/store/store-footer";
import StoreHeader from "@/components/store/store-header";
import StoreHydration from "@/components/store/store-hydration";

export default function StoreLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#18181B]">
      <Suspense fallback={null}>
        <StoreHydration />
      </Suspense>
      <StoreHeader />
      <div className="flex-1">{children}</div>
      <StoreFooter />
    </div>
  );
}
