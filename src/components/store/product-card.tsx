
import Link from "next/link";

export type ProductCardData = {
  id: string;
  name: string;
  category: string;
  price: number;
  oldPrice: number;
  rating: number;
  reviews: number;
  badge?: string;
  image: string;
};

export default function ProductCard({
  product,
}: {
  product: ProductCardData;
}) {
  return (
    <article className="group min-w-0">
      <Link
        href={`/products/${product.id}`}
        className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-zinc-100"
      >
        <div
          className="absolute inset-0 bg-cover bg-center transition duration-500 group-hover:scale-105"
          style={{ backgroundImage: `url('${product.image}')` }}
        />

        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1.5 text-[10px] font-bold tracking-wide">
            {product.badge}
          </span>
        )}

        <span
          aria-label="Wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-xl"
        >
          ♡
        </span>
      </Link>

      <div className="pt-4">
        <p className="text-xs text-zinc-500">{product.category}</p>

        <Link
          href={`/products/${product.id}`}
          className="mt-1 block text-sm font-semibold hover:underline sm:text-base"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex items-center gap-1 text-xs text-amber-500">
          <span>★</span>
          <span className="font-semibold text-zinc-700">
            {product.rating}
          </span>
          <span className="text-zinc-400">({product.reviews} reviews)</span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold">
            ₹{product.price.toLocaleString("en-IN")}
          </span>
          <span className="text-xs text-zinc-400 line-through">
            ₹{product.oldPrice.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </article>
  );
}
