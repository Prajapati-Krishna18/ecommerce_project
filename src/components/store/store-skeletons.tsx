export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white"
    >
      <div className="h-64 w-full animate-pulse bg-[#F8F8F8]" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-24 animate-pulse rounded bg-zinc-200" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-zinc-200" />
        <div className="h-3 w-28 animate-pulse rounded bg-zinc-100" />
        <div className="flex items-center gap-3 pt-1">
          <div className="h-6 w-20 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-14 animate-pulse rounded bg-zinc-100" />
        </div>
        <div className="mt-2 h-11 w-full animate-pulse rounded-lg bg-zinc-200" />
      </div>
    </div>
  );
}

export function ProductsListingSkeleton() {
  return (
    <main
      aria-label="Loading products"
      className="mx-auto w-full max-w-7xl flex-1 bg-white px-4 py-8 sm:px-6 lg:px-8 lg:py-10"
    >
      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Sidebar Skeleton */}
        <aside className="hidden h-fit space-y-6 rounded-xl border border-[#E4E4E7] bg-white p-5 lg:block">
          <div className="h-6 w-20 animate-pulse rounded bg-zinc-200" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="h-4 w-3/4 animate-pulse rounded bg-zinc-100"
              />
            ))}
          </div>
          <div className="h-10 w-full animate-pulse rounded-lg bg-zinc-100" />
          <div className="h-10 w-full animate-pulse rounded-lg bg-zinc-100" />
          <div className="h-11 w-full animate-pulse rounded-full bg-zinc-200" />
        </aside>

        {/* Main Listing Skeleton */}
        <div className="min-w-0 space-y-8">
          <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] px-6 py-12 sm:px-10">
            <div className="h-3 w-36 animate-pulse rounded bg-zinc-200" />
            <div className="mt-4 h-12 w-3/4 animate-pulse rounded bg-zinc-200" />
            <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-zinc-100" />
          </div>

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="h-7 w-44 animate-pulse rounded bg-zinc-200" />
              <div className="h-4 w-32 animate-pulse rounded bg-zinc-100" />
            </div>
            <div className="flex gap-3">
              <div className="h-11 w-56 animate-pulse rounded-lg bg-zinc-100" />
              <div className="h-11 w-36 animate-pulse rounded-lg bg-zinc-100" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <ProductCardSkeleton key={item} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export function ProductDetailsSkeleton() {
  return (
    <main
      aria-label="Loading product details"
      className="mx-auto w-full max-w-7xl bg-white px-5 py-10 lg:px-8"
    >
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="h-4 w-64 animate-pulse rounded bg-zinc-100" />
        <div className="h-9 w-36 animate-pulse rounded-lg bg-zinc-100" />
      </div>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <div>
          <div className="aspect-square w-full animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
          <div className="mt-4 grid grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="aspect-square animate-pulse rounded-xl border border-[#E4E4E7] bg-[#F8F8F8]"
              />
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="h-3 w-40 animate-pulse rounded bg-zinc-200" />
          <div className="h-10 w-4/5 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-44 animate-pulse rounded bg-zinc-100" />
          <div className="h-9 w-36 animate-pulse rounded bg-zinc-200" />
          <div className="h-24 w-full animate-pulse rounded-xl bg-[#F8F8F8]" />
          <div className="h-12 w-full animate-pulse rounded-lg bg-zinc-200" />
        </div>
      </div>
    </main>
  );
}

export function CategorySkeleton() {
  return (
    <main
      aria-label="Loading category"
      className="mx-auto w-full max-w-7xl bg-white px-5 py-10 lg:px-8"
    >
      <div className="mb-8 h-4 w-48 animate-pulse rounded bg-zinc-100" />
      <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] px-6 py-12 sm:px-10">
        <div className="h-3 w-32 animate-pulse rounded bg-zinc-200" />
        <div className="mt-4 h-10 w-64 animate-pulse rounded bg-zinc-200" />
        <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-zinc-100" />
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <ProductCardSkeleton key={item} />
        ))}
      </div>
    </main>
  );
}

export function CartSkeleton() {
  return (
    <main
      aria-label="Loading shopping cart"
      className="mx-auto w-full max-w-7xl bg-white px-5 py-10 lg:px-8"
    >
      <div className="h-4 w-36 animate-pulse rounded bg-zinc-100" />
      <div className="mt-6 h-10 w-56 animate-pulse rounded bg-zinc-200" />
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="flex flex-col gap-4 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:flex-row"
            >
              <div className="h-28 w-28 shrink-0 animate-pulse rounded-xl bg-[#F8F8F8]" />
              <div className="flex-1 space-y-3">
                <div className="h-3 w-24 animate-pulse rounded bg-zinc-100" />
                <div className="h-5 w-1/2 animate-pulse rounded bg-zinc-200" />
                <div className="h-9 w-28 animate-pulse rounded-lg bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
      </div>
    </main>
  );
}

export function WishlistSkeleton() {
  return (
    <main
      aria-label="Loading wishlist"
      className="mx-auto w-full max-w-7xl bg-white px-5 py-10 lg:px-8"
    >
      <div className="h-4 w-36 animate-pulse rounded bg-zinc-100" />
      <div className="mt-6 h-10 w-48 animate-pulse rounded bg-zinc-200" />
      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <ProductCardSkeleton key={item} />
        ))}
      </div>
    </main>
  );
}

export function OrdersSkeleton() {
  return (
    <main
      aria-label="Loading orders"
      className="mx-auto w-full max-w-7xl bg-white px-5 py-10 lg:px-8"
    >
      <div className="h-3 w-40 animate-pulse rounded bg-zinc-200" />
      <div className="mt-3 h-10 w-52 animate-pulse rounded bg-zinc-200" />

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]"
          />
        ))}
      </div>

      <div className="mt-8 space-y-4 rounded-2xl border border-[#E4E4E7] bg-white p-6">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-20 animate-pulse rounded-xl bg-[#F8F8F8]"
          />
        ))}
      </div>
    </main>
  );
}
