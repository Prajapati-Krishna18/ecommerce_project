import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { logoutAction } from "@/actions/auth.action";
import { requireAdmin } from "@/lib/auth-helpers";
import AdminSidebarNav from "@/components/admin/admin-sidebar-nav";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

async function AdminLayoutGate({ children }: { children: ReactNode }) {
  const admin = await requireAdmin("/admin");

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#18181B]">
      <header className="sticky top-0 z-40 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="text-xl font-black tracking-tight text-[#18181B]"
            >
              NOVA<span className="text-[#FBBF24]">.</span>
            </Link>
            <span className="rounded-md bg-[#FBBF24] px-2.5 py-0.5 text-xs font-bold text-black">
              ADMIN
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <span className="hidden text-xs text-[#71717A] sm:inline">
              Signed in as {admin.email}
            </span>
            <Link
              href="/products"
              className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
            >
              Storefront
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
              >
                Sign Out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-5 py-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-8">
        <aside className="h-fit rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 lg:sticky lg:top-24">
          <Suspense
            fallback={
              <div className="space-y-2">
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="h-9 animate-pulse rounded-lg bg-zinc-200"
                  />
                ))}
              </div>
            }
          >
            <AdminSidebarNav />
          </Suspense>
        </aside>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#71717A]">
          Verifying admin access...
        </div>
      }
    >
      <AdminLayoutGate>{children}</AdminLayoutGate>
    </Suspense>
  );
}
