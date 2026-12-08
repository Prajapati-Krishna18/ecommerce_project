"use client";

import Link from "next/link";

export default function StoreFooter() {
  return (
    <footer className="border-t border-[#E4E4E7] bg-[#F8F8F8] text-[#18181B]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <Link
            href="/"
            className="text-3xl font-black tracking-tight text-[#18181B]"
          >
            NOVA<span className="text-[#FBBF24]">.</span>
          </Link>

          <p className="mt-4 max-w-xs text-sm leading-7 text-[#71717A]">
            Discover quality products for your everyday life. Simple shopping,
            thoughtful design, better choices.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#18181B]">
            Explore
          </h3>
          <div className="mt-4 flex flex-col gap-3 text-sm text-[#71717A]">
            <Link href="/products" className="transition hover:text-[#18181B]">
              All products
            </Link>
            <Link href="/categories" className="transition hover:text-[#18181B]">
              Categories
            </Link>
            <Link href="/wishlist" className="transition hover:text-[#18181B]">
              Wishlist
            </Link>
            <Link href="/cart" className="transition hover:text-[#18181B]">
              Shopping cart
            </Link>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#18181B]">
            Information
          </h3>
          <div className="mt-4 flex flex-col gap-3 text-sm text-[#71717A]">
            <Link href="/about" className="transition hover:text-[#18181B]">
              About us
            </Link>
            <Link href="/contact" className="transition hover:text-[#18181B]">
              Contact
            </Link>
            <Link href="/terms" className="transition hover:text-[#18181B]">
              Terms &amp; conditions
            </Link>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#18181B]">
            Customer Support
          </h3>
          <p className="mt-4 text-sm leading-6 text-[#71717A]">
            Need help with an order, return request, or product inquiry? Reach
            our team directly.
          </p>

          <Link
            href="/contact"
            className="mt-4 inline-flex items-center justify-center rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
          >
            Contact Support →
          </Link>
        </div>
      </div>

      <div className="border-t border-[#E4E4E7]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-6 text-xs text-[#71717A] sm:flex-row lg:px-8">
          <p>© 2026 NOVA Store. All rights reserved.</p>
          <p>Designed for everyday living.</p>
        </div>
      </div>
    </footer>
  );
}
