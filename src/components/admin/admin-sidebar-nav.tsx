"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const adminNav = [
  { label: "Dashboard", href: "/admin", exact: true },
  { label: "Products", href: "/admin/products", exact: false },
  { label: "Add Product", href: "/admin/products/new", exact: true },
  { label: "Orders", href: "/admin/orders", exact: false },
  { label: "Reviews", href: "/admin/reviews", exact: false },
  { label: "Inquiries", href: "/admin/contact", exact: false },
  { label: "Users", href: "/admin/users", exact: false },
  { label: "Categories", href: "/admin/categories", exact: false },
  { label: "Reports", href: "/admin/reports", exact: false },
];

export default function AdminSidebarNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className="flex flex-wrap gap-1.5 lg:flex-col"
    >
      {adminNav.map((item) => {
        const isProductsParent =
          item.href === "/admin/products" && pathname === "/admin/products/new";
        const isActive = item.exact
          ? pathname === item.href
          : !isProductsParent &&
            (pathname === item.href || pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? "bg-[#FBBF24] font-semibold text-black"
                : "text-[#18181B] hover:bg-white hover:text-amber-600"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
