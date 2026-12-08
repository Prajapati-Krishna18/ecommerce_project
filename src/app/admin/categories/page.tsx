import { requireAdmin } from "@/lib/auth-helpers";

export default async function AdminCategoriesPage() {
  await requireAdmin("/admin/categories");

  return (
    <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
        Admin Management
      </p>
      <h1 className="mt-2 text-2xl font-bold text-[#18181B]">Categories</h1>
      <p className="mt-2 text-sm text-[#71717A]">
        This route is restricted to administrators. Category management tools
        will connect here next.
      </p>
    </section>
  );
}
