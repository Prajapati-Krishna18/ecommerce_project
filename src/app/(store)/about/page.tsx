import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About NOVA Store",
  description:
    "Learn about NOVA Store's curated everyday essentials, transparent INR pricing, and customer-first support.",
  alternates: { canonical: "/about" },
};

const whyChooseItems = [
  {
    title: "Curated Everyday Quality",
    description:
      "Every product across electronics, fashion, home living, and accessories is selected for practical daily use and clean, lasting design.",
  },
  {
    title: "Transparent Pricing",
    description:
      "Clear product pricing in INR with upfront discounts, no hidden checkout surprises, and honest product specifications.",
  },
  {
    title: "Streamlined Shopping",
    description:
      "Fast category browsing, multi-criteria filtering, saved wishlists, and a clutter-free checkout flow built for desktop and mobile.",
  },
  {
    title: "Responsive Support",
    description:
      "Dedicated help pages, clear order tracking tools, and accessible customer guidance whenever you need assistance.",
  },
];

const shoppingBenefits = [
  {
    label: "Shipping",
    title: "Free shipping over ₹999",
    detail:
      "Complimentary standard shipping on eligible orders above ₹999, with clear rates shown before checkout.",
  },
  {
    label: "Payment",
    title: "Cash on Delivery available",
    detail:
      "Flexible Cash on Delivery option at checkout for customers who prefer paying upon delivery.",
  },
  {
    label: "Returns",
    title: "Clear return guidance",
    detail:
      "Straightforward return and cancellation terms outlined transparently in our store policies.",
  },
  {
    label: "Accounts",
    title: "Saved orders & wishlist",
    detail:
      "Manage delivery addresses, revisit wishlist favorites, and review order status from one account dashboard.",
  },
];

export default function AboutPage() {
  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex items-center gap-2 text-sm text-[#71717A]"
        >
          <Link href="/" className="transition hover:text-[#18181B]">
            Home
          </Link>
          <span>/</span>
          <span className="font-medium text-[#18181B]">About Us</span>
        </nav>

        {/* Hero Section */}
        <section className="grid overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] lg:grid-cols-[1.15fr_1fr]">
          <div className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-600">
              About NOVA Store
            </p>

            <h1 className="mt-4 text-4xl font-semibold leading-tight text-[#18181B] sm:text-5xl">
              Everyday essentials,
              <span className="text-[#FBBF24]"> thoughtfully curated.</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-[#71717A] sm:text-base">
              NOVA Store is a modern online storefront built to make finding
              reliable electronics, timeless fashion, home &amp; living accents,
              and daily accessories effortless.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="rounded-lg bg-[#FBBF24] px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Explore Products →
              </Link>
              <Link
                href="/categories"
                className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
              >
                Browse Categories
              </Link>
            </div>
          </div>

          <div className="relative min-h-72 overflow-hidden bg-zinc-100 lg:min-h-full">
            <Image
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=85"
              alt="Curated NOVA Store lifestyle merchandise display"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
          </div>
        </section>

        {/* Introduction & Brand Story */}
        <section className="mt-14 grid items-center gap-10 lg:grid-cols-2">
          <div className="relative h-80 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] sm:h-96">
            <Image
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85"
              alt="Minimal modern interior featuring curated home and lifestyle design"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
              Our Brand Story
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B]">
              Designed around clarity, utility, and calm shopping.
            </h2>

            <p className="mt-5 text-sm leading-7 text-[#71717A] sm:text-base">
              Shopping online often means sorting through cluttered pages and
              overwhelming choices. NOVA Store was created around a simpler
              idea: bring together dependable everyday products in a clean,
              focused storefront where every item is easy to compare and
              understand.
            </p>

            <p className="mt-4 text-sm leading-7 text-[#71717A] sm:text-base">
              From wireless audio and smart wearables to minimalist backpacks,
              footwear, and ceramic home decor, our catalog focuses on products
              that balance visual restraint with practical function.
            </p>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="mt-14 grid gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-7 sm:p-8">
            <span className="inline-block rounded-md bg-[#FBBF24] px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">
              Our Mission
            </span>
            <h2 className="mt-4 text-2xl font-bold text-[#18181B]">
              Make thoughtful products easy to discover.
            </h2>
            <p className="mt-3 text-sm leading-7 text-[#71717A]">
              We aim to deliver a straightforward, transparent e-commerce
              experience—combining clean visual presentation, clear product
              details, and dependable everyday essentials at fair prices.
            </p>
          </article>

          <article className="rounded-2xl border border-[#E4E4E7] bg-white p-7 sm:p-8">
            <span className="inline-block rounded-md border border-[#E4E4E7] bg-[#F8F8F8] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#18181B]">
              Our Vision
            </span>
            <h2 className="mt-4 text-2xl font-bold text-[#18181B]">
              A trusted destination for modern living.
            </h2>
            <p className="mt-3 text-sm leading-7 text-[#71717A]">
              We are building NOVA Store to grow into a cohesive lifestyle
              marketplace where technology, wardrobe staples, and home objects
              work together seamlessly in your daily routine.
            </p>
          </article>
        </section>

        {/* Why Choose NOVA Store */}
        <section className="mt-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
              What Sets Us Apart
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#18181B]">
              Why Choose NOVA Store
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#71717A]">
              Every part of our storefront is structured around clarity,
              durability, and effortless navigation.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {whyChooseItems.map((item, index) => (
              <article
                key={item.title}
                className="rounded-2xl border border-[#E4E4E7] bg-white p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#FBBF24] text-sm font-bold text-black">
                  0{index + 1}
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#18181B]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#71717A]">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Visual Showcase + Service Highlights */}
        <section className="mt-16 grid items-center gap-8 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 sm:p-10 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
              Shopping Benefits
            </p>
            <h2 className="mt-2 text-3xl font-bold text-[#18181B]">
              Service highlights built for confidence.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#71717A]">
              From browsing categories to managing deliveries, every step is
              designed to stay predictable and user-friendly.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {shoppingBenefits.map((benefit) => (
                <div
                  key={benefit.title}
                  className="rounded-xl border border-[#E4E4E7] bg-white p-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-600">
                    {benefit.label}
                  </p>
                  <h3 className="mt-1.5 text-sm font-bold text-[#18181B]">
                    {benefit.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-5 text-[#71717A]">
                    {benefit.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative h-80 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white sm:h-[420px]">
            <Image
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85"
              alt="Cleanly arranged wardrobe and fashion essentials"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
          </div>
        </section>

        {/* Bottom Call to Action */}
        <section className="mt-16 rounded-2xl border border-[#E4E4E7] bg-white px-6 py-12 text-center sm:px-10">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
            Start Exploring
          </p>
          <h2 className="mt-3 text-3xl font-bold text-[#18181B] sm:text-4xl">
            Ready to find your next everyday favourite?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#71717A]">
            Browse our full collection across electronics, fashion, home &amp;
            living, and accessories—or reach out with any questions.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/products"
              className="rounded-lg bg-[#FBBF24] px-7 py-3.5 text-sm font-semibold text-black transition hover:bg-amber-300"
            >
              Shop All Products →
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-7 py-3.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
            >
              Contact Support
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
