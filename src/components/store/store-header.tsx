"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCartStore } from "@/lib/stores/cart.store";
import { useNotificationsStore } from "@/lib/stores/notifications.store";
import { useWishlistStore } from "@/lib/stores/wishlist.store";

const navigation = [
  { name: "Home", href: "/" },
  { name: "Shop", href: "/products" },
  { name: "Categories", href: "/categories" },
  { name: "About", href: "/about" },
  { name: "Contact", href: "/contact" },
];

function DesktopNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden items-center gap-8 md:flex"
    >
      {navigation.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.name}
            href={item.href}
            className={`text-sm font-medium transition ${isActive
                ? "font-semibold text-[#18181B] underline decoration-[#FBBF24] decoration-2 underline-offset-8"
                : "text-[#71717A] hover:text-[#18181B]"
              }`}
          >
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}

function MobileNav({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="border-t border-[#E4E4E7] bg-white px-5 py-4 md:hidden"
    >
      <div className="flex flex-col gap-2">
        {navigation.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onNavigate}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${isActive
                  ? "bg-[#FBBF24] font-semibold text-black"
                  : "text-[#18181B] hover:bg-[#F8F8F8]"
                }`}
            >
              {item.name}
            </Link>
          );
        })}

        <Link
          href="/terms"
          onClick={onNavigate}
          className={`rounded-lg px-3 py-2 text-sm font-medium transition ${pathname.startsWith("/terms")
              ? "bg-[#FBBF24] font-semibold text-black"
              : "text-[#71717A] hover:bg-[#F8F8F8] hover:text-[#18181B]"
            }`}
        >
          Terms &amp; Conditions
        </Link>
      </div>
    </nav>
  );
}

export default function StoreHeader() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");
  const cartItems = useCartStore((state) => state.items);
  const activeOwnerId = useCartStore((state) => state.activeOwnerId);
  const isGuest = !activeOwnerId || activeOwnerId === "guest";
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = useWishlistStore((state) => state.productIds.length);
  const unreadNotifications = useNotificationsStore(
    (state) => state.unreadCount
  );

  const handleHeaderSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = headerSearch.trim();
    setMobileMenuOpen(false);
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
  };

  return (
    <>
      <div className="border-b border-[#E4E4E7] bg-[#F8F8F8] px-4 py-2 text-center text-xs font-medium tracking-wide text-[#18181B]">
        Free shipping on orders over ₹2,000
      </div>

      <header className="sticky top-0 z-50 border-b border-[#E4E4E7] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link
            href="/"
            className="text-2xl font-black tracking-[-1.5px] text-[#18181B]"
          >
            NOVA<span className="text-[#FBBF24]">.</span>
          </Link>

          <Suspense
            fallback={
              <nav className="hidden items-center gap-8 md:flex">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="text-sm font-medium text-[#71717A]"
                  >
                    {item.name}
                  </Link>
                ))}
              </nav>
            }
          >
            <DesktopNav />
          </Suspense>

          <div className="flex items-center gap-2 sm:gap-3">
            <form
              role="search"
              onSubmit={handleHeaderSearch}
              className="hidden items-center lg:flex"
            >
              <input
                type="search"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search products..."
                aria-label="Search store products"
                className="w-44 rounded-full border border-[#E4E4E7] bg-[#F8F8F8] px-3.5 py-1.5 text-xs text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:w-56 focus:border-[#FBBF24] focus:bg-white"
              />
            </form>

            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-[#18181B] transition hover:border-[#E4E4E7] hover:bg-[#F8F8F8]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
                />
              </svg>
              {unreadNotifications > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FBBF24] px-1 text-[11px] font-bold text-black">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              aria-label="Account"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-[#18181B] transition hover:border-[#E4E4E7] hover:bg-[#F8F8F8]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.5 20.118a7.5 7.5 0 0 1 15 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.5-1.632Z"
                />
              </svg>
            </Link>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-[#18181B] transition hover:border-[#E4E4E7] hover:bg-[#F8F8F8]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
                />
              </svg>
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#E4E4E7] bg-white px-1 text-[11px] font-bold text-[#18181B]">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-[#18181B] transition hover:border-[#E4E4E7] hover:bg-[#F8F8F8]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z"
                />
              </svg>

              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FBBF24] px-1 text-[11px] font-bold text-black">
                  {cartCount}
                </span>
              )}
            </Link>

            {isGuest && (
              <Link
                href="/login"
                className="hidden rounded-full border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50 sm:inline-block"
              >
                Sign In
              </Link>
            )}

            <Link
              href="/products"
              className="hidden rounded-full bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300 sm:inline-block"
            >
              Shop now
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white text-[#18181B] md:hidden"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
                aria-hidden="true"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden">
            <form
              role="search"
              onSubmit={handleHeaderSearch}
              className="border-t border-[#E4E4E7] bg-[#F8F8F8] px-5 py-3"
            >
              <div className="flex gap-2">
                <input
                  type="search"
                  value={headerSearch}
                  onChange={(e) => setHeaderSearch(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Search store products mobile"
                  className="flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#FBBF24]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#FBBF24] px-3.5 py-2 text-xs font-semibold text-black"
                >
                  Search
                </button>
              </div>
            </form>
            <Suspense fallback={null}>
              <MobileNav onNavigate={() => setMobileMenuOpen(false)} />
            </Suspense>
          </div>
        )}
      </header>
    </>
  );
}
