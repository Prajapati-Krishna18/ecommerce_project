import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { calculateCartTotals } from "@/lib/pricing";

export type CartItem = {
  productId: string;
  name: string;
  price: number;
  image: string;
  variant: string;
  quantity: number;
  stock: number;
};

type CartActionResult = {
  ok: boolean;
  error?: string;
};

type CartState = {
  items: CartItem[];
  hasHydrated: boolean;
  activeOwnerId: string | null;
  isSyncing: boolean;
  errorMessage: string;

  addItem: (item: CartItem) => CartActionResult;
  removeItem: (productId: string, variant?: string) => void;
  increaseQuantity: (productId: string, variant?: string) => void;
  decreaseQuantity: (productId: string, variant?: string) => void;
  updateQuantity: (
    productId: string,
    variant: string,
    quantity: number
  ) => void;
  clearCart: () => void;
  setItems: (items: CartItem[]) => void;
  setHasHydrated: (value: boolean) => void;
  clearError: () => void;

  getSubtotal: () => number;
  getTotalQuantity: () => number;
  getFinalTotal: () => number;

  syncWithUser: (userId: string | null) => Promise<void>;
  resetForLogout: () => void;
};

function isLoggedInOwner(ownerId: string | null): ownerId is string {
  return Boolean(ownerId && ownerId !== "guest");
}

function normalizeVariant(variant?: string): string {
  return variant?.trim() || "Standard";
}

async function applyServerCartResponse(
  res: Response,
  set: (partial: Partial<CartState>) => void
) {
  const payload = (await res.json().catch(() => null)) as {
    items?: CartItem[];
    error?: string;
  } | null;

  if (!res.ok || !payload) {
    set({
      errorMessage: payload?.error ?? "Unable to synchronize cart with server.",
    });
    return;
  }

  if (Array.isArray(payload.items)) {
    set({ items: payload.items, errorMessage: "" });
  }
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      activeOwnerId: null,
      isSyncing: false,
      errorMessage: "",

      addItem: (newItem) => {
        if (!newItem.productId || newItem.stock < 1) {
          const msg = `${newItem.name || "This product"} is currently out of stock.`;
          set({ errorMessage: msg });
          return { ok: false, error: msg };
        }

        const variant = normalizeVariant(newItem.variant);
        const requestedQty = Math.max(1, Math.floor(newItem.quantity || 1));
        const currentItems = get().items;
        const existingItem = currentItems.find(
          (item) =>
            item.productId === newItem.productId &&
            normalizeVariant(item.variant) === variant
        );

        if (existingItem && existingItem.quantity >= newItem.stock) {
          const msg = `Maximum available stock (${newItem.stock}) already in cart for ${newItem.name}.`;
          set({ errorMessage: msg });
          return { ok: false, error: msg };
        }

        const nextItems = existingItem
          ? currentItems.map((item) =>
              item.productId === newItem.productId &&
              normalizeVariant(item.variant) === variant
                ? {
                    ...item,
                    price: newItem.price,
                    image: newItem.image,
                    stock: newItem.stock,
                    quantity: Math.min(
                      item.quantity + requestedQty,
                      newItem.stock
                    ),
                  }
                : item
            )
          : [
              ...currentItems,
              {
                ...newItem,
                variant,
                quantity: Math.min(requestedQty, newItem.stock),
              },
            ];

        set({ items: nextItems, errorMessage: "" });

        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          void fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: newItem.productId,
              quantity: requestedQty,
              variant,
            }),
          })
            .then((res) => applyServerCartResponse(res, set))
            .catch(() => {
              set({ errorMessage: "Unable to sync cart item to server." });
            });
        }

        return { ok: true };
      },

      removeItem: (productId, variant = "Standard") => {
        const targetVariant = normalizeVariant(variant);
        set((state) => ({
          items: state.items.filter(
            (item) =>
              !(
                item.productId === productId &&
                normalizeVariant(item.variant) === targetVariant
              )
          ),
          errorMessage: "",
        }));

        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          const params = new URLSearchParams({
            productId,
            variant: targetVariant,
          });
          void fetch(`/api/cart?${params.toString()}`, {
            method: "DELETE",
          })
            .then((res) => applyServerCartResponse(res, set))
            .catch(() => {
              set({ errorMessage: "Unable to remove item from server cart." });
            });
        }
      },

      increaseQuantity: (productId, variant = "Standard") => {
        const targetVariant = normalizeVariant(variant);
        const target = get().items.find(
          (item) =>
            item.productId === productId &&
            normalizeVariant(item.variant) === targetVariant
        );
        if (!target) return;

        if (target.quantity >= target.stock) {
          set({
            errorMessage: `Only ${target.stock} unit(s) of ${target.name} are available.`,
          });
          return;
        }

        const nextQty = target.quantity + 1;
        get().updateQuantity(productId, targetVariant, nextQty);
      },

      decreaseQuantity: (productId, variant = "Standard") => {
        const targetVariant = normalizeVariant(variant);
        const target = get().items.find(
          (item) =>
            item.productId === productId &&
            normalizeVariant(item.variant) === targetVariant
        );
        if (!target) return;

        if (target.quantity <= 1) {
          return;
        }

        get().updateQuantity(productId, targetVariant, target.quantity - 1);
      },

      updateQuantity: (productId, variant, quantity) => {
        const targetVariant = normalizeVariant(variant);
        const target = get().items.find(
          (item) =>
            item.productId === productId &&
            normalizeVariant(item.variant) === targetVariant
        );
        if (!target) return;

        if (quantity < 1) {
          get().removeItem(productId, targetVariant);
          return;
        }

        const clamped = Math.min(Math.floor(quantity), target.stock);
        const errorMsg =
          quantity > target.stock
            ? `Quantity adjusted to available stock (${target.stock}).`
            : "";

        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId &&
            normalizeVariant(item.variant) === targetVariant
              ? { ...item, quantity: clamped }
              : item
          ),
          errorMessage: errorMsg,
        }));

        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          void fetch("/api/cart", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId,
              variant: targetVariant,
              quantity: clamped,
            }),
          })
            .then((res) => applyServerCartResponse(res, set))
            .catch(() => {
              set({ errorMessage: "Unable to update cart quantity on server." });
            });
        }
      },

      clearCart: () => {
        set({ items: [], errorMessage: "" });

        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          void fetch("/api/cart?clear=true", { method: "DELETE" })
            .then((res) => applyServerCartResponse(res, set))
            .catch(() => {
              set({ errorMessage: "Unable to clear server cart." });
            });
        }
      },

      setItems: (items) => set({ items }),

      setHasHydrated: (value) => set({ hasHydrated: value }),

      clearError: () => set({ errorMessage: "" }),

      getSubtotal: () => calculateCartTotals(get().items).subtotal,

      getTotalQuantity: () => calculateCartTotals(get().items).totalQuantity,

      getFinalTotal: () => calculateCartTotals(get().items).total,

      resetForLogout: () =>
        set({
          items: [],
          activeOwnerId: "guest",
          isSyncing: false,
          errorMessage: "",
        }),

      syncWithUser: async (userId) => {
        const previousOwner = get().activeOwnerId;

        // Guest session
        if (!userId) {
          if (isLoggedInOwner(previousOwner)) {
            // Previous user logged out: wipe private cart from browser storage
            set({ items: [], activeOwnerId: "guest", errorMessage: "" });
          } else if (previousOwner === null) {
            set({ activeOwnerId: "guest" });
          }
          return;
        }

        const localGuestItems =
          previousOwner === "guest" || previousOwner === null
            ? get().items
            : [];

        // Switching directly between two authenticated accounts: clear prior items first
        if (isLoggedInOwner(previousOwner) && previousOwner !== userId) {
          set({ items: [], activeOwnerId: userId, isSyncing: true });
        } else {
          set({ isSyncing: true });
        }

        try {
          let res: Response;
          if (
            (previousOwner === "guest" || previousOwner === null) &&
            localGuestItems.length > 0
          ) {
            res = await fetch("/api/cart", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "merge",
                items: localGuestItems.map((item) => ({
                  productId: item.productId,
                  quantity: item.quantity,
                  variant: item.variant,
                })),
              }),
            });
          } else {
            res = await fetch("/api/cart");
          }

          if (!res.ok) {
            set({ isSyncing: false });
            return;
          }

          const payload = (await res.json()) as {
            items?: CartItem[];
            warnings?: string[];
          };

          set({
            items: Array.isArray(payload.items) ? payload.items : [],
            activeOwnerId: userId,
            isSyncing: false,
            errorMessage:
              payload.warnings && payload.warnings.length > 0
                ? payload.warnings[0]
                : "",
          });
        } catch {
          set({
            isSyncing: false,
            errorMessage: "Unable to synchronize cart right now.",
          });
        }
      },
    }),
    {
      name: "nova-cart",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        items: state.items,
        activeOwnerId: state.activeOwnerId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
