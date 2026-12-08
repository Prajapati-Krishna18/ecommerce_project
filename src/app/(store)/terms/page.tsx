import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Review NOVA Store terms of service, ordering rules, Cash on Delivery details, and privacy practices.",
  alternates: { canonical: "/terms" },
};

type TermsSection = {
  id: string;
  title: string;
  paragraphs: string[];
};

const termsSections: TermsSection[] = [
  {
    id: "introduction",
    title: "1. Introduction",
    paragraphs: [
      "Welcome to NOVA Store. These Terms & Conditions govern your access to and use of the NOVA Store website, storefront pages, account features, and product ordering flows.",
      "By browsing or placing an order through NOVA Store, you agree to review and abide by the terms outlined on this page. Note: This document is currently a template policy prepared for storefront development and requires confirmation by the store owner before commercial operation.",
    ],
  },
  {
    id: "account-responsibilities",
    title: "2. Account Responsibilities",
    paragraphs: [
      "When creating an account on NOVA Store, you are responsible for providing accurate contact and delivery information and keeping your login credentials confidential.",
      "You agree to notify the store promptly if you suspect unauthorized access to your account. We reserve the right to suspend accounts involved in fraudulent activity or misuse of storefront services.",
    ],
  },
  {
    id: "product-information-and-pricing",
    title: "3. Product Information and Pricing",
    paragraphs: [
      "We strive to display accurate product descriptions, specifications, stock counts, and photography across all catalog pages. Slight visual variations may occur depending on screen settings.",
      "All product prices are listed in Indian Rupees (INR) unless specified otherwise. Discount badges and original prices reflect promotional comparisons configured by the store and are subject to change prior to order placement.",
    ],
  },
  {
    id: "orders-and-order-confirmation",
    title: "4. Orders and Order Confirmation",
    paragraphs: [
      "Placing an item in your cart does not reserve inventory. An order is only considered submitted once you complete the checkout steps and receive an order confirmation on your Orders page.",
      "NOVA Store reserves the right to review, verify, or decline orders in cases of pricing errors, incomplete shipping details, or suspected automated abuse.",
    ],
  },
  {
    id: "payment-and-cash-on-delivery",
    title: "5. Payment and Cash on Delivery",
    paragraphs: [
      "In the current NOVA Store setup, Cash on Delivery (COD) is supported as the primary order settlement method. Online payment gateways are not enabled in this preview build.",
      "For Cash on Delivery orders, the full order total is payable upon delivery. Accepted payment methods at the time of commercial launch should be confirmed by the store owner.",
    ],
  },
  {
    id: "shipping-and-delivery",
    title: "6. Shipping and Delivery",
    paragraphs: [
      "Orders over ₹999 may qualify for complimentary standard shipping as displayed across the storefront, while orders below the threshold may incur a flat shipping fee calculated at checkout.",
      "Estimated processing and delivery timeframes are guidelines only (sample estimate: 1–2 business days for processing and 3–7 business days for delivery) and should be confirmed once logistics partners are finalized.",
    ],
  },
  {
    id: "cancellation-policy",
    title: "7. Cancellation Policy",
    paragraphs: [
      "Customers may request order cancellation before the order enters the shipping or dispatch stage through their account Orders section or by contacting store support.",
      "Once an order has been dispatched, cancellation may no longer be possible and the request will follow the store's standard return process after delivery.",
    ],
  },
  {
    id: "returns-and-refunds",
    title: "8. Returns and Refunds",
    paragraphs: [
      "Sample policy placeholder: Eligible items may be returned within 7 days of delivery provided they remain unused, undamaged, and in original packaging with all tags and accessories included.",
      "Refund timing, inspection criteria, and non-returnable item categories must be finalized and confirmed by the store owner before live customer transactions begin.",
    ],
  },
  {
    id: "product-availability",
    title: "9. Product Availability",
    paragraphs: [
      "All items shown on NOVA Store are subject to stock availability. While stock indicators are displayed on product detail pages, inventory levels may change during peak demand.",
      "If an item becomes unavailable after an order is submitted, the store will notify you promptly to arrange an alternative or cancel the affected item.",
    ],
  },
  {
    id: "privacy-and-personal-information",
    title: "10. Privacy and Personal Information",
    paragraphs: [
      "Customer details such as name, email address, phone number, and shipping addresses are collected solely to process orders, maintain account functionality, and provide customer support.",
      "A dedicated Privacy Policy detailing data retention, cookie usage, and third-party services should be published and legally reviewed alongside these Terms before production deployment.",
    ],
  },
  {
    id: "limitation-of-liability",
    title: "11. Limitation of Liability",
    paragraphs: [
      "To the extent permitted by applicable law, NOVA Store shall not be liable for indirect, incidental, or consequential damages arising from temporary service interruptions, courier delays, or third-party infrastructure issues.",
      "Nothing in these sample terms limits any statutory consumer rights that cannot be excluded under local law. Final liability wording must be reviewed by qualified legal counsel.",
    ],
  },
  {
    id: "contact-information",
    title: "12. Contact Information",
    paragraphs: [
      "For questions regarding these Terms & Conditions, order inquiries, or policy clarifications, please visit our Contact Us page.",
      "Sample placeholder contact details (replace before launch): support@novastore.example | +91 00000 00000 | 123 Sample Commerce Street, Placeholder Business District, City 000000.",
    ],
  },
];

export default function TermsPage() {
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
          <span className="font-medium text-[#18181B]">
            Terms &amp; Conditions
          </span>
        </nav>

        {/* Hero Section */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] px-6 py-10 sm:px-10 sm:py-14">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-md bg-[#FBBF24] px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">
              Store Policies
            </span>
            <span className="text-xs font-medium text-[#71717A]">
              Last updated: December 7, 2026
            </span>
          </div>

          <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-[#18181B] sm:text-5xl">
            Terms &amp;
            <span className="text-[#FBBF24]"> Conditions</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#71717A] sm:text-base">
            Please read these terms carefully before placing an order or using
            your NOVA Store account.
          </p>

          <div className="mt-6 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-xs leading-6 text-[#18181B] sm:text-sm">
            <strong>Notice:</strong> These terms are structured template policies
            with sample business placeholders. They have not been legally
            reviewed and require confirmation by the NOVA Store owner and legal
            counsel prior to commercial launch.
          </div>
        </section>

        {/* Table of Contents + Policy Sections */}
        <div className="mt-10 grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* Table of Contents */}
          <aside className="h-fit rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-5 lg:sticky lg:top-28">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#18181B]">
              Table of Contents
            </h2>

            <nav aria-label="Terms sections" className="mt-4 space-y-1.5">
              {termsSections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="block rounded-lg px-3 py-2 text-sm text-[#71717A] transition hover:bg-white hover:text-[#18181B]"
                >
                  {section.title}
                </a>
              ))}
            </nav>

            <div className="mt-6 border-t border-[#E4E4E7] pt-5">
              <Link
                href="/contact"
                className="block w-full rounded-lg bg-[#FBBF24] px-4 py-2.5 text-center text-sm font-semibold text-black transition hover:bg-amber-300"
              >
                Questions? Contact Us →
              </Link>
            </div>
          </aside>

          {/* Sections Content */}
          <div className="space-y-6">
            {termsSections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-28 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8"
              >
                <h2 className="text-xl font-bold text-[#18181B] sm:text-2xl">
                  {section.title}
                </h2>

                <div className="mt-4 space-y-3 text-sm leading-7 text-[#71717A] sm:text-base">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}

            {/* Bottom Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
              <div>
                <h3 className="text-base font-bold text-[#18181B]">
                  Need clarification on any policy?
                </h3>
                <p className="mt-1 text-sm text-[#71717A]">
                  Reach out through our Contact Us page or continue browsing the
                  store.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-amber-300"
                >
                  Contact Support
                </Link>
                <Link
                  href="/products"
                  className="rounded-lg border border-[#E4E4E7] bg-white px-5 py-2.5 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24]"
                >
                  Back to Shop
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
