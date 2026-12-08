export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-label="Loading admin view">
      <div className="h-36 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
    </div>
  );
}
