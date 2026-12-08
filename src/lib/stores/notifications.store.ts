import { create } from "zustand";

type NotificationsState = {
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  refreshUnreadCount: () => Promise<void>;
  resetForLogout: () => void;
};

export const useNotificationsStore = create<NotificationsState>()((set) => ({
  unreadCount: 0,

  setUnreadCount: (count: number) =>
    set({ unreadCount: Math.max(0, Math.floor(count)) }),

  refreshUnreadCount: async () => {
    try {
      const res = await fetch("/api/notifications?limit=1", {
        cache: "no-store",
      });
      if (!res.ok) {
        if (res.status === 401) {
          set({ unreadCount: 0 });
        }
        return;
      }
      const payload = (await res.json().catch(() => null)) as {
        unreadCount?: number;
      } | null;
      if (payload && typeof payload.unreadCount === "number") {
        set({ unreadCount: Math.max(0, payload.unreadCount) });
      }
    } catch {
      // Non-blocking navbar badge check
    }
  },

  resetForLogout: () => set({ unreadCount: 0 }),
}));
