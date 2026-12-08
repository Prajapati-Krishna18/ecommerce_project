"use client";

import { useEffect, useRef, useState } from "react";
import type { ContactInquiryDTO, ContactStatus } from "@/lib/contact-types";

type AdminContactResponse = {
  inquiries: ContactInquiryDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    newCount: number;
    inProgressCount: number;
    resolvedCount: number;
  };
};

const STATUS_BADGE_STYLES: Record<ContactStatus, string> = {
  NEW: "border border-[#FBBF24] bg-amber-50 text-amber-800",
  IN_PROGRESS: "border border-blue-200 bg-blue-50 text-blue-700",
  RESOLVED: "border border-emerald-200 bg-emerald-50 text-emerald-700",
};

export default function AdminContactClient({
  initialData,
}: {
  initialData: AdminContactResponse;
}) {
  const [data, setData] = useState<AdminContactResponse>(initialData);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [selectedInquiry, setSelectedInquiry] =
    useState<ContactInquiryDTO | null>(initialData.inquiries[0] ?? null);
  const [adminNotesDraft, setAdminNotesDraft] = useState(
    initialData.inquiries[0]?.adminNotes ?? ""
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const isFirstRender = useRef(true);
  const [reloadTick, setReloadTick] = useState(0);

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
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        params.set("page", String(page));
        params.set("limit", "12");

        const res = await fetch(`/api/admin/contact?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const payload = (await res.json().catch(() => null)) as
          | (AdminContactResponse & { error?: string })
          | null;

        if (!res.ok || !payload) {
          throw new Error(
            payload?.error ?? "Unable to load customer inquiries."
          );
        }

        setData(payload);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to load customer inquiries."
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
  }, [search, statusFilter, page, reloadTick]);

  const handleSelectInquiry = async (inquiry: ContactInquiryDTO) => {
    setSelectedInquiry(inquiry);
    setAdminNotesDraft(inquiry.adminNotes);
    setActionMessage("");

    try {
      const res = await fetch(
        `/api/admin/contact/${encodeURIComponent(inquiry.id)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const payload = (await res.json()) as { inquiry?: ContactInquiryDTO };
        if (payload.inquiry) {
          setSelectedInquiry(payload.inquiry);
          setAdminNotesDraft(payload.inquiry.adminNotes);
        }
      }
    } catch {
      // Fall back to row snapshot
    }
  };

  const handleUpdateInquiryStatus = async (
    inquiryId: string,
    nextStatus: ContactStatus
  ) => {
    if (isUpdating) return;
    setIsUpdating(true);
    setErrorMessage("");
    setActionMessage("");

    try {
      const res = await fetch(
        `/api/admin/contact/${encodeURIComponent(inquiryId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: nextStatus,
            adminNotes: adminNotesDraft.trim(),
          }),
        }
      );

      const payload = (await res.json().catch(() => null)) as {
        inquiry?: ContactInquiryDTO;
        error?: string;
      } | null;

      if (!res.ok || !payload?.inquiry) {
        setErrorMessage(payload?.error ?? "Unable to update inquiry status.");
        return;
      }

      setSelectedInquiry(payload.inquiry);
      setAdminNotesDraft(payload.inquiry.adminNotes);
      setActionMessage(
        `Inquiry marked as ${payload.inquiry.status.replaceAll("_", " ")}.`
      );
      setReloadTick((prev) => prev + 1);
    } catch {
      setErrorMessage("Network error while updating inquiry.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
          Customer Support Desk
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#18181B] sm:text-3xl">
          Contact Inquiries<span className="text-[#FBBF24]">.</span>
        </h1>
        <p className="mt-2 text-sm text-[#71717A]">
          Review submitted support tickets, record internal notes, and update
          inquiry resolution statuses.
        </p>
      </section>

      {/* Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Total Inquiries
          </p>
          <p className="mt-2 text-3xl font-bold text-[#18181B]">
            {data.stats.total}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            New
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {data.stats.newCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            In Progress
          </p>
          <p className="mt-2 text-3xl font-bold text-blue-700">
            {data.stats.inProgressCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Resolved
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {data.stats.resolvedCount}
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
          placeholder="Search customer name, email, or subject..."
          aria-label="Search contact inquiries"
          className="flex-1 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        />

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
        >
          <option value="ALL">All Statuses</option>
          <option value="NEW">NEW</option>
          <option value="IN_PROGRESS">IN PROGRESS</option>
          <option value="RESOLVED">RESOLVED</option>
        </select>

        {(search || statusFilter !== "ALL") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("ALL");
              setPage(1);
            }}
            className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:border-[#FBBF24]"
          >
            Reset
          </button>
        )}
      </section>

      {actionMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
        >
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage("")}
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

      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        {/* Inquiry Listing */}
        <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
          <div className="border-b border-[#E4E4E7] px-5 py-4">
            <h2 className="font-bold text-[#18181B]">
              Inquiries ({data.totalCount})
            </h2>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-20 animate-pulse rounded-xl bg-[#F8F8F8]"
                />
              ))}
            </div>
          ) : data.inquiries.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#71717A]">
              No inquiries found matching your filters.
            </div>
          ) : (
            <div className="divide-y divide-[#E4E4E7]">
              {data.inquiries.map((item) => {
                const isSelected = selectedInquiry?.id === item.id;
                const submittedDate = new Date(
                  item.createdAt
                ).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleSelectInquiry(item)}
                    className={`w-full p-5 text-left transition ${
                      isSelected ? "bg-amber-50/60" : "hover:bg-[#F8F8F8]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#18181B]">
                        {item.name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_BADGE_STYLES[item.status]}`}
                      >
                        {item.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#71717A]">{item.email}</p>
                    <p className="mt-2 truncate text-sm font-semibold text-[#18181B]">
                      {item.subject}
                    </p>
                    <p className="mt-1 text-[11px] text-[#71717A]">
                      Submitted {submittedDate}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E4E4E7] px-5 py-3.5">
              <button
                type="button"
                disabled={data.currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] disabled:opacity-40"
              >
                ← Prev
              </button>
              <span className="text-xs text-[#71717A]">
                Page {data.currentPage} of {data.totalPages}
              </span>
              <button
                type="button"
                disabled={data.currentPage >= data.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(data.totalPages, p + 1))
                }
                className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </section>

        {/* Inquiry Detail Panel */}
        <section className="h-fit rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
          {selectedInquiry ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E4E7] pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Inquiry Details
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-[#18181B]">
                    {selectedInquiry.subject}
                  </h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${STATUS_BADGE_STYLES[selectedInquiry.status]}`}
                >
                  {selectedInquiry.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="space-y-1.5 text-xs text-[#71717A]">
                <p>
                  <span className="font-semibold text-[#18181B]">From:</span>{" "}
                  {selectedInquiry.name} ({selectedInquiry.email})
                </p>
                {selectedInquiry.phone && (
                  <p>
                    <span className="font-semibold text-[#18181B]">Phone:</span>{" "}
                    {selectedInquiry.phone}
                  </p>
                )}
                <p>
                  <span className="font-semibold text-[#18181B]">
                    Received:
                  </span>{" "}
                  {new Date(selectedInquiry.createdAt).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E4E7] bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                  Customer Message
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#18181B]">
                  {selectedInquiry.message}
                </p>
              </div>

              <div>
                <label
                  htmlFor="admin-contact-notes"
                  className="block text-xs font-semibold text-[#18181B]"
                >
                  Internal Admin Notes
                </label>
                <textarea
                  id="admin-contact-notes"
                  rows={3}
                  maxLength={1000}
                  value={adminNotesDraft}
                  onChange={(e) => setAdminNotesDraft(e.target.value)}
                  placeholder="Optional resolution notes..."
                  className="mt-1.5 w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                />
              </div>

              <div className="space-y-2 border-t border-[#E4E4E7] pt-4">
                <p className="text-xs font-semibold text-[#18181B]">
                  Update Status
                </p>
                <div className="flex flex-wrap gap-2">
                  {(["NEW", "IN_PROGRESS", "RESOLVED"] as const).map(
                    (statusOption) => (
                      <button
                        key={statusOption}
                        type="button"
                        disabled={isUpdating}
                        onClick={() =>
                          handleUpdateInquiryStatus(
                            selectedInquiry.id,
                            statusOption
                          )
                        }
                        className={`rounded-lg px-3.5 py-2 text-xs font-bold transition disabled:opacity-50 ${
                          selectedInquiry.status === statusOption
                            ? "bg-[#FBBF24] text-black"
                            : "border border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#FBBF24]"
                        }`}
                      >
                        {statusOption.replaceAll("_", " ")}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-[#71717A]">
              Select an inquiry from the list to view message details and update
              its status.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
