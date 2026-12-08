"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import EmptyState from "@/components/store/empty-state";
import type {
  NotificationDTO,
  NotificationType,
} from "@/lib/notifications-types";
import { useNotificationsStore } from "@/lib/stores/notifications.store";

type NotificationsData = {
  notifications: NotificationDTO[];
  unreadCount: number;
  totalCount: number;
  currentPage: number;
  totalPages: number;
};

const TYPE_LABELS: Record<NotificationType, string> = {
  ORDER_PLACED: "Order Placed",
  ORDER_CONFIRMED: "Order Confirmed",
  ORDER_SHIPPED: "Shipped",
  ORDER_DELIVERED: "Delivered",
  ORDER_CANCELLED: "Cancelled",
  RETURN_UPDATE: "Return Update",
  SYSTEM: "Store Update",
};

export default function NotificationsClient({
  initialData,
}: {
  initialData: NotificationsData;
}) {
  const [data, setData] = useState<NotificationsData>(initialData);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  const setGlobalUnreadCount = useNotificationsStore(
    (state) => state.setUnreadCount
  );

  useEffect(() => {
    setGlobalUnreadCount(initialData.unreadCount);
  }, [initialData.unreadCount, setGlobalUnreadCount]);

  const loadNotifications = async (
    nextFilter: "all" | "unread" = filter,
    nextPage = page
  ) => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch(
        `/api/notifications?filter=${nextFilter}&page=${nextPage}&limit=20`,
        { cache: "no-store" }
      );
      const payload = (await res.json().catch(() => null)) as
        | (NotificationsData & { error?: string })
        | null;

      if (!res.ok || !payload) {
        throw new Error(payload?.error ?? "Unable to load notifications.");
      }

      setData(payload);
      setGlobalUnreadCount(payload.unreadCount);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Unable to load notifications."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (nextFilter: "all" | "unread") => {
    setFilter(nextFilter);
    setPage(1);
    void loadNotifications(nextFilter, 1);
  };

  const handleMarkRead = async (notificationId: string) => {
    if (busyId) return;
    setBusyId(notificationId);
    setErrorMessage("");

    try {
      const res = await fetch(
        `/api/notifications/${encodeURIComponent(notificationId)}`,
        { method: "PATCH" }
      );
      const payload = (await res.json().catch(() => null)) as {
        notification?: NotificationDTO;
        unreadCount?: number;
        error?: string;
      } | null;

      if (!res.ok || !payload?.notification) {
        setErrorMessage(
          payload?.error ?? "Unable to mark notification as read."
        );
        return;
      }

      const nextUnread = payload.unreadCount ?? Math.max(0, data.unreadCount - 1);
      setGlobalUnreadCount(nextUnread);
      setData((prev) => ({
        ...prev,
        unreadCount: nextUnread,
        notifications:
          filter === "unread"
            ? prev.notifications.filter((n) => n.id !== notificationId)
            : prev.notifications.map((n) =>
                n.id === notificationId ? payload.notification! : n
              ),
      }));
    } catch {
      setErrorMessage("Network error while updating notification.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (isMarkingAll || data.unreadCount === 0) return;
    setIsMarkingAll(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/notifications/read-all", {
        method: "PATCH",
      });
      const payload = (await res.json().catch(() => null)) as {
        unreadCount?: number;
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorMessage(
          payload?.error ?? "Unable to mark all notifications as read."
        );
        return;
      }

      setGlobalUnreadCount(0);
      setData((prev) => ({
        ...prev,
        unreadCount: 0,
        notifications:
          filter === "unread"
            ? []
            : prev.notifications.map((n) => ({
                ...n,
                isRead: true,
                readAt: n.readAt || new Date().toISOString(),
              })),
      }));
    } catch {
      setErrorMessage("Network error while updating notifications.");
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId: string) => {
    if (busyId) return;
    setBusyId(notificationId);
    setErrorMessage("");

    try {
      const res = await fetch(
        `/api/notifications/${encodeURIComponent(notificationId)}`,
        { method: "DELETE" }
      );
      const payload = (await res.json().catch(() => null)) as {
        unreadCount?: number;
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorMessage(payload?.error ?? "Unable to delete notification.");
        return;
      }

      const nextUnread = payload?.unreadCount ?? data.unreadCount;
      setGlobalUnreadCount(nextUnread);
      setData((prev) => ({
        ...prev,
        unreadCount: nextUnread,
        totalCount: Math.max(0, prev.totalCount - 1),
        notifications: prev.notifications.filter(
          (n) => n.id !== notificationId
        ),
      }));
    } catch {
      setErrorMessage("Network error while deleting notification.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-6">
          <div>
            <Link
              href="/account"
              className="text-sm font-semibold text-[#71717A] transition hover:text-[#18181B]"
            >
              ← Back to Account
            </Link>

            <p className="mt-6 text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Activity &amp; Updates
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#18181B] sm:text-4xl">
              Notification Center<span className="text-[#FBBF24]">.</span>
            </h1>
            <p className="mt-2 text-sm text-[#71717A]">
              Stay updated on your orders, shipping milestones, cancellations,
              and return requests.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-[#E4E4E7] bg-[#F8F8F8] px-3.5 py-1.5 text-xs font-semibold text-[#18181B]">
              {data.unreadCount} unread
            </span>

            {data.unreadCount > 0 && (
              <button
                type="button"
                disabled={isMarkingAll}
                onClick={handleMarkAllRead}
                className="rounded-lg bg-[#FBBF24] px-4 py-2 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
              >
                {isMarkingAll ? "Marking all..." : "Mark All as Read"}
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleFilterChange("all")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                filter === "all"
                  ? "bg-[#FBBF24] text-black"
                  : "border border-[#E4E4E7] bg-white text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              All Notifications
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange("unread")}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                filter === "unread"
                  ? "bg-[#FBBF24] text-black"
                  : "border border-[#E4E4E7] bg-white text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              Unread Only ({data.unreadCount})
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadNotifications(filter, page)}
            className="text-xs font-semibold text-[#71717A] underline underline-offset-4 hover:text-[#18181B]"
          >
            Refresh
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => void loadNotifications(filter, page)}
              className="text-xs font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]"
              />
            ))}
          </div>
        ) : data.notifications.length === 0 ? (
          <EmptyState
            icon="orders"
            title={
              filter === "unread"
                ? "No unread notifications"
                : "No notifications yet"
            }
            description={
              filter === "unread"
                ? "You are all caught up! Switch to All Notifications to view past updates."
                : "Notifications will appear here whenever you place orders or when shipping/return statuses change."
            }
            actionLabel={filter === "unread" ? "View All" : "Browse Products"}
            actionHref={filter === "unread" ? undefined : "/products"}
            onAction={
              filter === "unread" ? () => handleFilterChange("all") : undefined
            }
            secondaryLabel="View My Orders"
            secondaryHref="/orders"
          />
        ) : (
          <section className="space-y-4">
            {data.notifications.map((notification) => {
              const formattedDate = new Date(
                notification.createdAt
              ).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });
              const isBusy = busyId === notification.id;

              return (
                <article
                  key={notification.id}
                  className={`rounded-2xl border p-5 transition sm:p-6 ${
                    notification.isRead
                      ? "border-[#E4E4E7] bg-white"
                      : "border-[#FBBF24] bg-amber-50/40"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          notification.isRead ? "bg-[#E4E4E7]" : "bg-[#FBBF24]"
                        }`}
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#18181B]">
                            {TYPE_LABELS[notification.type]}
                          </span>
                          <span className="text-xs text-[#71717A]">
                            {formattedDate}
                          </span>
                          {!notification.isRead && (
                            <span className="rounded bg-[#FBBF24] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
                              Unread
                            </span>
                          )}
                        </div>

                        <h2 className="mt-2 text-base font-bold text-[#18181B]">
                          {notification.title}
                        </h2>
                        <p className="mt-1 text-sm leading-6 text-[#71717A]">
                          {notification.message}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {notification.orderId && (
                        <Link
                          href={`/orders/${notification.orderId}`}
                          className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                        >
                          View Order →
                        </Link>
                      )}

                      {!notification.isRead && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkRead(notification.id)}
                          className="rounded-lg bg-[#FBBF24] px-3.5 py-1.5 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                        >
                          Mark as Read
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(notification.id)}
                        className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {data.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-xl border border-[#E4E4E7] bg-white px-5 py-3.5">
                <button
                  type="button"
                  disabled={data.currentPage <= 1}
                  onClick={() => {
                    const nextPage = Math.max(1, data.currentPage - 1);
                    setPage(nextPage);
                    void loadNotifications(filter, nextPage);
                  }}
                  className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] disabled:opacity-40"
                >
                  ← Previous
                </button>
                <span className="text-xs text-[#71717A]">
                  Page {data.currentPage} of {data.totalPages}
                </span>
                <button
                  type="button"
                  disabled={data.currentPage >= data.totalPages}
                  onClick={() => {
                    const nextPage = Math.min(
                      data.totalPages,
                      data.currentPage + 1
                    );
                    setPage(nextPage);
                    void loadNotifications(filter, nextPage);
                  }}
                  className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
