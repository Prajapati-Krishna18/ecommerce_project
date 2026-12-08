"use client";

import { useEffect, useRef, useState } from "react";
import type { AdminUserDTO } from "@/app/api/admin/users/route";

type AdminUsersResponse = {
  users: AdminUserDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalUsers: number;
    activeUsers: number;
    adminCount: number;
  };
};

export default function AdminUsersClient({
  initialData,
  currentAdminId,
}: {
  initialData: AdminUsersResponse;
  currentAdminId: string;
}) {
  const [data, setData] = useState<AdminUsersResponse>(initialData);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (roleFilter !== "ALL") params.set("role", roleFilter);
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        params.set("page", String(page));
        params.set("limit", "15");

        const res = await fetch(`/api/admin/users?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const payload = (await res.json().catch(() => null)) as
          | (AdminUsersResponse & { error?: string })
          | null;

        if (!res.ok || !payload) {
          throw new Error(payload?.error ?? "Unable to load users.");
        }

        setData(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Unable to load users."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, roleFilter, statusFilter, page, reloadTick]);

  const handleUpdateUser = async (
    targetUser: AdminUserDTO,
    patch: { role?: "USER" | "ADMIN"; isActive?: boolean }
  ) => {
    if (busyUserId) return;
    setBusyUserId(targetUser.id);
    setErrorMessage("");
    setFeedback("");

    try {
      const res = await fetch(
        `/api/admin/users/${encodeURIComponent(targetUser.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        }
      );

      const payload = (await res.json().catch(() => null)) as {
        user?: AdminUserDTO;
        error?: string;
      } | null;

      if (!res.ok || !payload?.user) {
        setErrorMessage(payload?.error ?? "Unable to update user account.");
        return;
      }

      setFeedback(
        `Updated ${payload.user.email}: role ${payload.user.role}, status ${
          payload.user.isActive ? "Active" : "Suspended"
        }.`
      );
      setReloadTick((prev) => prev + 1);
    } catch {
      setErrorMessage("Network error while updating user.");
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
          Customer &amp; Role Administration
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
          Users Management<span className="text-[#FBBF24]">.</span>
        </h1>
        <p className="mt-2 text-sm text-[#71717A]">
          Monitor registered NOVA Store accounts, review order counts, and
          manage customer roles or account status.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Total Accounts
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {data.stats.totalUsers}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Active Accounts
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {data.stats.activeUsers}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Administrators
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {data.stats.adminCount}
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-col gap-3 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-4 sm:flex-row sm:items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search users by name, email, or phone..."
          aria-label="Search users"
          className="flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        />

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by role"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        >
          <option value="ALL">All Roles</option>
          <option value="USER">Customers (USER)</option>
          <option value="ADMIN">Admins (ADMIN)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by account status"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active Only</option>
          <option value="INACTIVE">Suspended Only</option>
        </select>
      </section>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback("")}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-14 animate-pulse rounded-xl bg-[#F8F8F8]"
              />
            ))}
          </div>
        ) : data.users.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#71717A]">
            No users match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E4E4E7] bg-[#F8F8F8] text-xs font-bold uppercase tracking-wider text-[#71717A]">
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Provider</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Orders</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {data.users.map((u) => {
                  const isSelf = u.id === currentAdminId;
                  const isBusy = busyUserId === u.id;

                  return (
                    <tr key={u.id} className="hover:bg-[#F8F8F8]/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#18181B]">
                          {u.name}
                          {isSelf && (
                            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#71717A]">{u.email}</p>
                      </td>
                      <td className="px-4 py-4 text-xs capitalize text-[#71717A]">
                        {u.provider}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                            u.role === "ADMIN"
                              ? "border border-[#FBBF24] bg-amber-50 text-amber-800"
                              : "border border-[#E4E4E7] bg-[#F8F8F8] text-[#18181B]"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-semibold text-[#18181B]">
                        {u.orderCount}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                            u.isActive
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border border-red-200 bg-red-50 text-red-700"
                          }`}
                        >
                          {u.isActive ? "Active" : "Suspended"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isSelf ? (
                          <span className="text-xs text-[#71717A]">
                            Protected session
                          </span>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateUser(u, {
                                  role: u.role === "ADMIN" ? "USER" : "ADMIN",
                                })
                              }
                              className="rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] disabled:opacity-50"
                            >
                              {u.role === "ADMIN" ? "Set USER" : "Make ADMIN"}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateUser(u, { isActive: !u.isActive })
                              }
                              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                                u.isActive
                                  ? "border-red-200 bg-white text-red-600 hover:bg-red-50"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              {u.isActive ? "Suspend" : "Activate"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data.totalPages > 1 && (
        <nav
          aria-label="Users pagination"
          className="flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-white px-5 py-3.5 text-xs"
        >
          <span className="text-[#71717A]">
            Page {data.currentPage} of {data.totalPages} ({data.totalCount}{" "}
            users)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={data.currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 font-semibold disabled:opacity-40"
            >
              ← Prev
            </button>
            <button
              type="button"
              disabled={data.currentPage >= data.totalPages}
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 font-semibold disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
