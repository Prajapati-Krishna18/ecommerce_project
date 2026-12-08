import Image from "next/image";
import Link from "next/link";
import SafeProductImage from "@/components/store/safe-product-image";
import WishlistToggleButton from "@/components/store/wishlist-toggle-button";
import type { ProductDTO } from "@/lib/products-service";

const categories = [
  {
    name: "Electronics",
    description: "Technology for everyday life",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800",
    href: "/categories/electronics",
  },
  {
    name: "Fashion",
    description: "Find your personal style",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800",
    href: "/categories/fashion",
  },
  {
    name: "Home & Living",
    description: "Make your space beautiful",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800",
    href: "/categories/home-living",
  },
];

export function HeroSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-7 lg:px-8">
      <div className="grid items-center gap-8 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-7 sm:p-12 lg:grid-cols-[1.15fr_0.85fr] lg:p-14">
        <div className="max-w-xl">
          <span className="mb-6 inline-block rounded-full border border-[#FBBF24] bg-amber-50 px-4 py-1.5 text-xs font-bold uppercase tracking-[2.5px] text-amber-800">
            NOVA Store Collection
          </span>

          <h1 className="text-4xl font-black leading-[1.08] tracking-tight text-[#18181B] sm:text-5xl lg:text-6xl">
            Upgrade your
            <br />
            <span className="text-amber-600">everyday</span> essentials.
          </h1>

          <p className="mt-5 max-w-md text-base leading-7 text-[#71717A] sm:text-lg">
            Discover thoughtfully crafted electronics, fashion, footwear, and
            lifestyle pieces curated in one place.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-3 rounded-full bg-[#FBBF24] px-8 py-4 text-sm font-bold text-black transition hover:bg-amber-300"
            >
              Explore Collection <span>→</span>
            </Link>
            <Link
              href="/categories"
              className="inline-flex items-center rounded-full border border-[#E4E4E7] bg-white px-7 py-4 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
            >
              Browse Categories
            </Link>
          </div>
        </div>

        <div className="relative h-[320px] overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white sm:h-[380px]">
          <Image
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=85"
            alt="Curated NOVA Store collection"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover object-center"
          />
          <div className="absolute bottom-4 right-4 rounded-xl border border-[#E4E4E7] bg-white/95 px-4 py-2.5 text-right shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-600">
              Free Delivery
            </p>
            <p className="text-xs font-medium text-[#18181B]">
              On orders over ₹2,000
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CategorySection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
      <div className="mb-9 flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
            Explore our collection
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
            Shop by category
          </h2>
        </div>

        <Link
          href="/categories"
          className="hidden text-sm font-semibold text-[#18181B] underline decoration-[#FBBF24] underline-offset-4 hover:text-amber-600 sm:block"
        >
          View all categories →
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Link
            key={category.name}
            href={category.href}
            className="group overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
          >
            <div className="relative h-64 overflow-hidden bg-[#F8F8F8]">
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover object-center transition duration-500 group-hover:scale-105"
              />
            </div>

            <div className="p-6">
              <h3 className="text-xl font-bold text-[#18181B]">
                {category.name}
              </h3>
              <p className="mt-1.5 text-sm text-[#71717A]">
                {category.description}
              </p>
              <p className="mt-4 text-xs font-bold text-amber-700">
                Explore category →
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function FeaturedProductsGrid({
  products,
}: {
  products: ProductDTO[];
}) {
  return (
    <section className="border-y border-[#E4E4E7] bg-[#F8F8F8] py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mb-9 flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Handpicked for you
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              Featured products
            </h2>
          </div>

          <Link
            href="/products"
            className="hidden text-sm font-semibold text-[#18181B] underline decoration-[#FBBF24] underline-offset-4 hover:text-amber-600 sm:block"
          >
            View all products →
          </Link>
        </div>

        {products.length === 0 ? (
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-10 text-center text-sm text-[#71717A]">
            Explore our full product catalog to discover new arrivals.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <article
                key={product.id}
                className="group overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white transition duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-md"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-[#F8F8F8]">
                  <Link
                    href={`/products/${product.id}`}
                    className="block h-full w-full"
                  >
                    <SafeProductImage
                      src={product.images[0]}
                      alt={product.name}
                      className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-105"
                    />
                  </Link>

                  <span className="pointer-events-none absolute left-3 top-3 rounded-md bg-[#FBBF24] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-black">
                    Featured
                  </span>

                  <WishlistToggleButton
                    product={product}
                    className="absolute right-3 top-3"
                  />
                </div>

                <div className="p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                    {product.category}
                  </p>
                  <Link href={`/products/${product.id}`}>
                    <h3 className="mt-1.5 line-clamp-2 min-h-11 text-sm font-semibold text-[#18181B] transition hover:text-amber-600 sm:text-base">
                      {product.name}
                    </h3>
                  </Link>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-[#18181B]">
                      ₹{product.price.toLocaleString("en-IN")}
                    </span>
                    {product.originalPrice > product.price && (
                      <span className="text-xs text-[#71717A] line-through">
                        ₹{product.originalPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function PromoSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
      <div className="grid overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] md:grid-cols-2">
        <div className="flex flex-col justify-center px-8 py-14 sm:px-14 lg:px-16">
          <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
            The NOVA Promise
          </p>

          <h2 className="mt-4 text-4xl font-bold leading-tight text-[#18181B] sm:text-5xl">
            Good things.
            <br />
            Better prices.
          </h2>

          <p className="mt-5 max-w-md leading-7 text-[#71717A]">
            Shop verified everyday tech, footwear, accessories, and home
            essentials with Cash on Delivery support.
          </p>

          <Link
            href="/products"
            className="mt-8 w-fit rounded-full bg-[#FBBF24] px-7 py-3.5 text-sm font-bold text-black transition hover:bg-amber-300"
          >
            Shop the offers →
          </Link>
        </div>

        <div className="relative min-h-[300px] overflow-hidden bg-white md:min-h-full">
          <Image
            src="https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=1200"
            alt="NOVA Store seasonal curation"
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover object-center"
          />
        </div>
      </div>
    </section>
  );
}

export function BenefitsSection() {
  const benefits = [
    {
      label: "01",
      title: "Fast delivery",
      text: "Reliable delivery directly to your doorstep",
    },
    {
      label: "02",
      title: "Cash on Delivery",
      text: "Pay conveniently at delivery with transparent pricing",
    },
    {
      label: "03",
      title: "Customer support",
      text: "Dedicated support desk & real-time order updates",
    },
  ];

  return (
    <section className="border-y border-[#E4E4E7] bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-3 lg:px-8">
        {benefits.map((benefit) => (
          <div
            key={benefit.title}
            className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 text-center"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FBBF24] text-xs font-bold text-black">
              {benefit.label}
            </span>
            <h3 className="mt-4 font-bold text-[#18181B]">{benefit.title}</h3>
            <p className="mt-1.5 text-sm text-[#71717A]">{benefit.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
