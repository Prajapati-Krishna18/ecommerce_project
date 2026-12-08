"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/lib/stores/cart.store";
import { useNotificationsStore } from "@/lib/stores/notifications.store";
import { useWishlistStore } from "@/lib/stores/wishlist.store";

export default function StoreHydration() {
  const pathname = usePathname();
  const cartHydrated = useCartStore((state) => state.hasHydrated);
  const wishlistHydrated = useWishlistStore((state) => state.hasHydrated);
  const lastCheckedUserRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    void useCartStore.persist.rehydrate();
    void useWishlistStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!cartHydrated || !wishlistHydrated) return;

    let cancelled = false;

    async function syncSessionState() {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const session = (await res.json().catch(() => null)) as {
          user?: { id?: string };
        } | null;

        if (cancelled) return;

        const sessionUserId = session?.user?.id ?? null;

        if (sessionUserId) {
          void useNotificationsStore.getState().refreshUnreadCount();
        } else {
          useNotificationsStore.getState().resetForLogout();
          const prevCartOwner = useCartStore.getState().activeOwnerId;
          const prevWishOwner = useWishlistStore.getState().activeOwnerId;
          if (prevCartOwner && prevCartOwner !== "guest") {
            useCartStore.getState().resetForLogout();
          }
          if (prevWishOwner && prevWishOwner !== "guest") {
            useWishlistStore.getState().resetForLogout();
          }
        }

        // Avoid redundant sync calls on route change when user & owner haven't changed
        const cartOwner = useCartStore.getState().activeOwnerId;
        const wishlistOwner = useWishlistStore.getState().activeOwnerId;
        const expectedOwner = sessionUserId ?? "guest";

        if (
          lastCheckedUserRef.current === sessionUserId &&
          cartOwner === expectedOwner &&
          wishlistOwner === expectedOwner
        ) {
          return;
        }

        lastCheckedUserRef.current = sessionUserId;

        await Promise.all([
          useCartStore.getState().syncWithUser(sessionUserId),
          useWishlistStore.getState().syncWithUser(sessionUserId),
        ]);
      } catch {
        // Keep local guest persistence intact if session endpoint is temporarily unreachable
      }
    }

    void syncSessionState();
    return () => {
      cancelled = true;
    };
  }, [cartHydrated, wishlistHydrated, pathname]);

  return null;
}
