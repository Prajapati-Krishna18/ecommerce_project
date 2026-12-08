import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "./contact-form";

export const metadata: Metadata = {
  title: "Contact Support",
  description:
    "Submit product inquiries, order questions, or support messages to the NOVA Store desk.",
  alternates: { canonical: "/contact" },
};

const faqs = [
  {
    question: "How long does order delivery usually take?",
    answer:
      "Standard orders are typically processed within 1–2 business days and delivered within 3–7 business days depending on your location. Exact delivery estimates will be confirmed once shipping carriers are integrated.",
  },
  {
    question: "Is Cash on Delivery (COD) supported?",
    answer:
      "Yes, Cash on Delivery is available as an option during checkout for eligible orders. Online payment gateways are not enabled in the current store preview.",
  },
  {
    question: "How can I track or cancel my order?",
    answer:
      "Signed-in customers can view order status and details from the Orders page in their account dashboard. Orders may be cancelled before they are dispatched.",
  },
  {
    question: "What is your return and refund policy?",
    answer:
      "Return and refund terms are outlined on our Terms & Conditions page. Items must generally be unused and in their original packaging within the return window set by the store.",
  },
];

export default function ContactPage() {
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
          <span className="font-medium text-[#18181B]">Contact Us</span>
        </nav>

        {/* Hero Section */}
        <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] px-6 py-10 sm:px-10 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-600">
            Get in Touch
          </p>

          <h1 className="mt-4 max-w-2xl text-4xl font-semibold leading-tight text-[#18181B] sm:text-5xl">
            We are here to
            <span className="text-[#FBBF24]"> help you.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#71717A] sm:text-base">
            Have a question about an order, a product in our catalog, or store
            policies? Reach out using the form below or browse our quick
            answers.
          </p>
        </section>

        {/* Form + Contact Details */}
        <section className="mt-10 grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          <ContactForm />

          <aside className="space-y-6">
            <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
                Contact Information
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#18181B]">
                NOVA Store Desk
              </h2>
              <p className="mt-2 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-xs leading-5 text-[#71717A]">
                Note: The contact details below are sample placeholders and must
                be replaced with verified business details before launch.
              </p>

              <div className="mt-6 space-y-5">
                <div className="flex items-start gap-4 rounded-xl border border-[#E4E4E7] bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FBBF24] text-black">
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
                        d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                      />
                    </svg>
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Email (Sample)
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#18181B]">
                      support@novastore.example
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-xl border border-[#E4E4E7] bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FBBF24] text-black">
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
                        d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 0 1-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z"
                      />
                    </svg>
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Phone (Sample)
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#18181B]">
                      +91 00000 00000
                    </p>
                    <p className="mt-0.5 text-xs text-[#71717A]">
                      Mon–Sat, 9:00 AM – 6:00 PM (Sample hours)
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 rounded-xl border border-[#E4E4E7] bg-white p-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FBBF24] text-black">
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
                        d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                      />
                    </svg>
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      Business Address (Sample)
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[#18181B]">
                      123 Sample Commerce Street, Placeholder Business District,
                      City 000000
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
              <h3 className="text-base font-bold text-[#18181B]">
                Helpful Links
              </h3>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                >
                  Browse Products
                </Link>
                <Link
                  href="/orders"
                  className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                >
                  Track Orders
                </Link>
                <Link
                  href="/terms"
                  className="rounded-lg border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                >
                  Terms &amp; Conditions
                </Link>
              </div>
            </div>
          </aside>
        </section>

        {/* FAQ Section */}
        <section className="mt-16 border-t border-[#E4E4E7] pt-12">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
              Common Questions
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-[#71717A]">
              Quick answers about ordering, shipping, and store policies.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-[#E4E4E7] bg-white p-5 open:border-[#FBBF24] open:bg-[#F8F8F8]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-[#18181B]">
                  <span>{faq.question}</span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E4E4E7] bg-white text-sm font-bold text-[#18181B] group-open:border-[#FBBF24] group-open:bg-[#FBBF24]">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-6 text-[#71717A]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
