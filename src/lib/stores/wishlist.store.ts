import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { ProductDTO } from "@/lib/products-service";

type WishlistState = {
  productIds: string[];
  products: ProductDTO[];
  hasHydrated: boolean;
  activeOwnerId: string | null;
  isSyncing: boolean;
  errorMessage: string;

  addItem: (productId: string, productSnapshot?: ProductDTO) => void;
  removeItem: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  toggleItem: (productId: string, productSnapshot?: ProductDTO) => void;
  clearWishlist: () => void;
  setHasHydrated: (value: boolean) => void;
  clearError: () => void;

  syncWithUser: (userId: string | null) => Promise<void>;
  fetchWishlistProducts: () => Promise<void>;
  resetForLogout: () => void;
};

function isLoggedInOwner(ownerId: string | null): ownerId is string {
  return Boolean(ownerId && ownerId !== "guest");
}

async function applyServerWishlistResponse(
  res: Response,
  set: (partial: Partial<WishlistState>) => void
) {
  const payload = (await res.json().catch(() => null)) as {
    productIds?: string[];
    products?: ProductDTO[];
    error?: string;
  } | null;

  if (!res.ok || !payload) {
    set({
      errorMessage:
        payload?.error ?? "Unable to synchronize wishlist with server.",
    });
    return;
  }

  set({
    productIds: Array.isArray(payload.productIds) ? payload.productIds : [],
    products: Array.isArray(payload.products) ? payload.products : [],
    errorMessage: "",
  });
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      productIds: [],
      products: [],
      hasHydrated: false,
      activeOwnerId: null,
      isSyncing: false,
      errorMessage: "",

      addItem: (productId, productSnapshot) => {
        if (!productId) return;
        const alreadySaved = get().productIds.includes(productId);
        if (alreadySaved) return;

        set((state) => ({
          productIds: [...state.productIds, productId],
          products:
            productSnapshot &&
            !state.products.some((item) => item.id === productId)
              ? [...state.products, productSnapshot]
              : state.products,
          errorMessage: "",
        }));

        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          void fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          })
            .then((res) => applyServerWishlistResponse(res, set))
            .catch(() => {
              set({ errorMessage: "Unable to save item to server wishlist." });
            });
        }
      },

      removeItem: (productId) => {
        set((state) => ({
          productIds: state.productIds.filter((id) => id !== productId),
          products: state.products.filter((item) => item.id !== productId),
          errorMessage: "",
        }));

        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          void fetch(`/api/wishlist/${encodeURIComponent(productId)}`, {
            method: "DELETE",
          })
            .then((res) => applyServerWishlistResponse(res, set))
            .catch(() => {
              set({
                errorMessage: "Unable to remove item from server wishlist.",
              });
            });
        }
      },

      isWishlisted: (productId) => get().productIds.includes(productId),

      toggleItem: (productId, productSnapshot) => {
        if (get().isWishlisted(productId)) {
          get().removeItem(productId);
        } else {
          get().addItem(productId, productSnapshot);
        }
      },

      clearWishlist: () => {
        set({ productIds: [], products: [], errorMessage: "" });

        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          void fetch("/api/wishlist?clear=true", { method: "DELETE" })
            .then((res) => applyServerWishlistResponse(res, set))
            .catch(() => {
              set({ errorMessage: "Unable to clear server wishlist." });
            });
        }
      },

      setHasHydrated: (value) => set({ hasHydrated: value }),

      clearError: () => set({ errorMessage: "" }),

      resetForLogout: () =>
        set({
          productIds: [],
          products: [],
          activeOwnerId: "guest",
          isSyncing: false,
          errorMessage: "",
        }),

      fetchWishlistProducts: async () => {
        const ownerId = get().activeOwnerId;
        if (isLoggedInOwner(ownerId)) {
          set({ isSyncing: true });
          try {
            const res = await fetch("/api/wishlist");
            await applyServerWishlistResponse(res, set);
          } catch {
            set({ errorMessage: "Failed to load wishlist products." });
          } finally {
            set({ isSyncing: false });
          }
          return;
        }

        // Guest user: hydrate full product details for saved IDs from public product endpoint
        const ids = get().productIds;
        if (ids.length === 0) {
          set({ products: [] });
          return;
        }

        set({ isSyncing: true });
        try {
          const fetched = await Promise.all(
            ids.map(async (id) => {
              const res = await fetch(`/api/products/${encodeURIComponent(id)}`);
              if (!res.ok) return null;
              const data = (await res.json().catch(() => null)) as {
                product?: ProductDTO;
              } | null;
              return data?.product ?? null;
            })
          );
          const validProducts = fetched.filter(
            (item): item is ProductDTO => item !== null
          );
          set({
            products: validProducts,
            productIds: validProducts.map((p) => p.id),
            errorMessage: "",
          });
        } catch {
          set({ errorMessage: "Failed to load wishlist products." });
        } finally {
          set({ isSyncing: false });
        }
      },

      syncWithUser: async (userId) => {
        const previousOwner = get().activeOwnerId;

        if (!userId) {
          if (isLoggedInOwner(previousOwner)) {
            set({
              productIds: [],
              products: [],
              activeOwnerId: "guest",
              errorMessage: "",
            });
          } else if (previousOwner === null) {
            set({ activeOwnerId: "guest" });
          }
          return;
        }

        const localGuestIds =
          previousOwner === "guest" || previousOwner === null
            ? get().productIds
            : [];

        if (isLoggedInOwner(previousOwner) && previousOwner !== userId) {
          set({
            productIds: [],
            products: [],
            activeOwnerId: userId,
            isSyncing: true,
          });
        } else {
          set({ isSyncing: true });
        }

        try {
          let res: Response;
          if (
            (previousOwner === "guest" || previousOwner === null) &&
            localGuestIds.length > 0
          ) {
            res = await fetch("/api/wishlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "merge",
                productIds: localGuestIds,
              }),
            });
          } else {
            res = await fetch("/api/wishlist");
          }

          if (!res.ok) {
            set({ isSyncing: false });
            return;
          }

          const payload = (await res.json()) as {
            productIds?: string[];
            products?: ProductDTO[];
          };

          set({
            productIds: Array.isArray(payload.productIds)
              ? payload.productIds
              : [],
            products: Array.isArray(payload.products) ? payload.products : [],
            activeOwnerId: userId,
            isSyncing: false,
            errorMessage: "",
          });
        } catch {
          set({
            isSyncing: false,
            errorMessage: "Unable to synchronize wishlist right now.",
          });
        }
      },
    }),
    {
      name: "nova-wishlist",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        productIds: state.productIds,
        products: state.products,
        activeOwnerId: state.activeOwnerId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
