"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import EmptyState from "@/components/store/empty-state";
import SafeProductImage from "@/components/store/safe-product-image";
import { CartSkeleton } from "@/components/store/store-skeletons";
import type { OrderDTO, SavedAddressDTO } from "@/lib/orders-service";
import { calculateCartTotals } from "@/lib/pricing";
import { useCartStore, type CartItem } from "@/lib/stores/cart.store";
import {
  addressSchema,
  checkoutSchema,
  type AddressFormInput,
  type CheckoutFormInput,
} from "@/lib/validation";

type ServerCartValidation = {
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  totalQuantity: number;
  warnings?: string[];
  error?: string;
};

type AccountAddressesResponse = {
  user?: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  addresses?: SavedAddressDTO[];
};

function createIdempotencyKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `cod-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function CheckoutPage() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const setItems = useCartStore((state) => state.setItems);
  const clearCart = useCartStore((state) => state.clearCart);

  const [savedAddresses, setSavedAddresses] = useState<SavedAddressDTO[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [showNewAddressModalForm, setShowNewAddressModalForm] = useState(false);

  const [isValidating, setIsValidating] = useState(true);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [validationError, setValidationError] = useState("");
  const [serverTotals, setServerTotals] = useState<{
    subtotal: number;
    shipping: number;
    total: number;
    totalQuantity: number;
  } | null>(null);

  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  const checkoutForm = useForm<CheckoutFormInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: "",
      customerEmail: "",
      phone: "",
      street: "",
      city: "",
      state: "",
      postalCode: "",
      country: "India",
      deliveryInstructions: "",
      saveAddress: false,
    },
  });

  const newAddressForm = useForm<AddressFormInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      label: "Home",
      fullName: "",
      phone: "",
      street: "",
      city: "",
      state: "",
      postalCode: "",
      country: "India",
      isDefault: false,
    },
  });

  const applySavedAddress = (addr: SavedAddressDTO) => {
    setSelectedAddressId(addr.id);
    checkoutForm.setValue("fullName", addr.fullName, { shouldValidate: true });
    checkoutForm.setValue("phone", addr.phone, { shouldValidate: true });
    checkoutForm.setValue("street", addr.street, { shouldValidate: true });
    checkoutForm.setValue("city", addr.city, { shouldValidate: true });
    checkoutForm.setValue("state", addr.state, { shouldValidate: true });
    checkoutForm.setValue("postalCode", addr.postalCode, {
      shouldValidate: true,
    });
    checkoutForm.setValue("country", addr.country || "India");
  };

  useEffect(() => {
    if (!hasHydrated) return;

    let cancelled = false;

    async function loadCheckoutContext() {
      setIsValidating(true);
      setValidationError("");

      try {
        const [cartRes, addrRes] = await Promise.all([
          fetch("/api/cart", { cache: "no-store" }),
          fetch("/api/account/addresses", { cache: "no-store" }),
        ]);

        if (cancelled) return;

        if (addrRes.ok) {
          const addrPayload =
            (await addrRes.json()) as AccountAddressesResponse;
          if (!cancelled && addrPayload) {
            const loadedAddresses = addrPayload.addresses ?? [];
            setSavedAddresses(loadedAddresses);

            if (addrPayload.user) {
              if (!checkoutForm.getValues("customerEmail")) {
                checkoutForm.setValue(
                  "customerEmail",
                  addrPayload.user.email || ""
                );
              }
              if (!checkoutForm.getValues("fullName")) {
                checkoutForm.setValue("fullName", addrPayload.user.name || "");
              }
              if (!checkoutForm.getValues("phone")) {
                checkoutForm.setValue("phone", addrPayload.user.phone || "");
              }
            }

            if (loadedAddresses.length > 0) {
              const preferred =
                loadedAddresses.find((a) => a.isDefault) ?? loadedAddresses[0];
              setSelectedAddressId(preferred.id);
              checkoutForm.setValue("fullName", preferred.fullName);
              checkoutForm.setValue("phone", preferred.phone);
              checkoutForm.setValue("street", preferred.street);
              checkoutForm.setValue("city", preferred.city);
              checkoutForm.setValue("state", preferred.state);
              checkoutForm.setValue("postalCode", preferred.postalCode);
              checkoutForm.setValue("country", preferred.country || "India");
            }
          }
        }

        if (cartRes.ok) {
          const payload = (await cartRes.json()) as ServerCartValidation;
          if (cancelled) return;

          setItems(payload.items);
          setServerTotals({
            subtotal: payload.subtotal,
            shipping: payload.shipping,
            total: payload.total,
            totalQuantity: payload.totalQuantity,
          });
          setValidationWarnings(payload.warnings ?? []);
          return;
        }

        const errorPayload = (await cartRes.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (cartRes.status === 401) {
          setValidationError("Please sign in to complete your checkout.");
        } else {
          setValidationError(
            errorPayload?.error ?? "Unable to verify cart with server."
          );
        }
      } catch {
        if (!cancelled) {
          setValidationError(
            "Network error while loading your checkout details."
          );
        }
      } finally {
        if (!cancelled) {
          setIsValidating(false);
        }
      }
    }

    void loadCheckoutContext();

    return () => {
      cancelled = true;
    };
  }, [hasHydrated, setItems, checkoutForm]);

  if (!hasHydrated || (isValidating && items.length > 0)) {
    return <CartSkeleton />;
  }

  const computedTotals = serverTotals ?? calculateCartTotals(items);
  const hasOutOfStockItem = items.some(
    (item) => item.stock <= 0 || item.quantity > item.stock
  );

  const handleSaveNewAccountAddress = async (values: AddressFormInput) => {
    setValidationError("");

    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: values.label || "Home",
          fullName: values.fullName.trim(),
          phone: values.phone.trim(),
          street: values.street.trim(),
          city: values.city.trim(),
          state: values.state.trim(),
          postalCode: values.postalCode.trim(),
          country: values.country || "India",
          isDefault: savedAddresses.length === 0,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        addresses?: SavedAddressDTO[];
        error?: string;
        fieldErrors?: Partial<Record<keyof AddressFormInput, string>>;
      } | null;

      if (!res.ok || !payload?.addresses) {
        if (payload?.fieldErrors) {
          for (const [key, msg] of Object.entries(payload.fieldErrors)) {
            if (msg) {
              newAddressForm.setError(key as keyof AddressFormInput, {
                type: "server",
                message: msg,
              });
            }
          }
        }
        setValidationError(
          payload?.error ?? "Unable to save new address to your account."
        );
        return;
      }

      setSavedAddresses(payload.addresses);
      const newest = payload.addresses[payload.addresses.length - 1];
      if (newest) {
        applySavedAddress(newest);
      }
      setShowNewAddressModalForm(false);
      newAddressForm.reset();
    } catch {
      setValidationError("Network error while saving your address.");
    }
  };

  const handlePlaceOrder = async (values: CheckoutFormInput) => {
    if (isSubmitting || items.length === 0 || hasOutOfStockItem) {
      return;
    }

    const activeKey = idempotencyKey || createIdempotencyKey();
    if (!idempotencyKey) {
      setIdempotencyKey(activeKey);
    }

    setValidationError("");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod: "COD",
          idempotencyKey: activeKey,
          saveAddress: values.saveAddress && !selectedAddressId,
          deliveryInstructions: values.deliveryInstructions.trim(),
          shippingAddress: {
            fullName: values.fullName.trim(),
            customerEmail: values.customerEmail.trim(),
            phone: values.phone.trim(),
            street: values.street.trim(),
            city: values.city.trim(),
            state: values.state.trim(),
            postalCode: values.postalCode.trim(),
            country: values.country || "India",
          },
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        order?: OrderDTO;
        error?: string;
        fieldErrors?: Partial<Record<keyof CheckoutFormInput, string>>;
      } | null;

      if (!res.ok || !payload?.order) {
        if (payload?.fieldErrors) {
          for (const [key, msg] of Object.entries(payload.fieldErrors)) {
            if (msg) {
              checkoutForm.setError(key as keyof CheckoutFormInput, {
                type: "server",
                message: msg,
              });
            }
          }
        }
        setValidationError(
          payload?.error ?? "Unable to place your order. Please try again."
        );
        setIdempotencyKey(createIdempotencyKey());
        return;
      }

      clearCart();
      router.replace(
        `/checkout/success?order=${encodeURIComponent(payload.order.orderNumber)}`
      );
    } catch {
      setValidationError(
        "Network error while submitting your order. Please retry safely."
      );
    }
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = checkoutForm;

  const {
    register: registerAddr,
    handleSubmit: handleSubmitAddr,
    formState: { errors: addrErrors, isSubmitting: isSavingAddress },
  } = newAddressForm;

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-6xl px-5 py-10 lg:px-8">
        {/* Header */}
        <div className="mb-8 border-b border-[#E4E4E7] pb-6">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs font-medium text-[#71717A]"
          >
            <Link href="/" className="transition hover:text-[#18181B]">
              Home
            </Link>
            <span>/</span>
            <Link href="/cart" className="transition hover:text-[#18181B]">
              Cart
            </Link>
            <span>/</span>
            <span className="text-[#18181B]">Checkout</span>
          </nav>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
            Secure Checkout
          </h1>
          <p className="mt-1.5 text-sm text-[#71717A]">
            Confirm your customer details, select or enter a delivery address,
            and place your Cash on Delivery order.
          </p>
        </div>

        {validationError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {validationError}
          </div>
        )}

        {validationWarnings.length > 0 && (
          <div
            role="status"
            className="mb-6 space-y-1 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-[#18181B]"
          >
            <p className="font-semibold">Cart Updated After Live Verification</p>
            {validationWarnings.map((warning) => (
              <p key={warning} className="text-xs text-[#71717A]">
                • {warning}
              </p>
            ))}
          </div>
        )}

        {items.length === 0 ? (
          <EmptyState
            icon="cart"
            title="Your cart is empty"
            description="Add items to your cart before proceeding to checkout."
            actionLabel="Browse Products"
            actionHref="/products"
            secondaryLabel="View Wishlist"
            secondaryHref="/wishlist"
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_400px]">
            {/* Left Column */}
            <div className="space-y-8">
              {/* Saved Addresses + Delivery Form */}
              <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#18181B]">
                      1. Customer &amp; Delivery Address
                    </h2>
                    <p className="mt-1 text-xs text-[#71717A]">
                      Choose a saved account address or enter delivery details
                      below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setShowNewAddressModalForm((prev) => !prev)
                    }
                    className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                  >
                    {showNewAddressModalForm
                      ? "Close Add Address"
                      : "+ Add Saved Address"}
                  </button>
                </div>

                {savedAddresses.length > 0 && (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {savedAddresses.map((addr) => {
                      const isSelected = addr.id === selectedAddressId;
                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className={`rounded-xl border p-4 text-left transition ${
                            isSelected
                              ? "border-[#FBBF24] bg-amber-50/70 ring-1 ring-[#FBBF24]"
                              : "border-[#E4E4E7] bg-[#F8F8F8] hover:border-zinc-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded border border-[#E4E4E7] bg-white px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#18181B]">
                              {addr.label}
                              {addr.isDefault ? " • Default" : ""}
                            </span>
                            <span className="text-xs font-semibold text-[#71717A]">
                              {isSelected ? "Selected" : "Use Address"}
                            </span>
                          </div>
                          <p className="mt-2.5 text-sm font-bold text-[#18181B]">
                            {addr.fullName}
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#71717A]">
                            {addr.street}, {addr.city}, {addr.state} -{" "}
                            {addr.postalCode}
                          </p>
                          <p className="mt-1 text-xs font-medium text-[#18181B]">
                            {addr.phone}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {showNewAddressModalForm && (
                  <form
                    onSubmit={handleSubmitAddr(handleSaveNewAccountAddress)}
                    noValidate
                    className="mt-5 grid gap-4 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-5 sm:grid-cols-2"
                  >
                    <p className="text-sm font-bold text-[#18181B] sm:col-span-2">
                      Save New Address to Account
                    </p>
                    <div>
                      <label
                        htmlFor="new-addr-label"
                        className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                      >
                        Address Label
                      </label>
                      <input
                        id="new-addr-label"
                        type="text"
                        placeholder="Home / Work"
                        aria-invalid={Boolean(addrErrors.label)}
                        aria-describedby={
                          addrErrors.label ? "new-addr-label-err" : undefined
                        }
                        {...registerAddr("label")}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      {addrErrors.label && (
                        <p
                          id="new-addr-label-err"
                          role="alert"
                          className="mt-1 text-xs text-red-600"
                        >
                          {addrErrors.label.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="new-addr-fullName"
                        className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                      >
                        Recipient Name
                      </label>
                      <input
                        id="new-addr-fullName"
                        type="text"
                        placeholder="Full name"
                        aria-invalid={Boolean(addrErrors.fullName)}
                        aria-describedby={
                          addrErrors.fullName
                            ? "new-addr-fullName-err"
                            : undefined
                        }
                        {...registerAddr("fullName")}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      {addrErrors.fullName && (
                        <p
                          id="new-addr-fullName-err"
                          role="alert"
                          className="mt-1 text-xs text-red-600"
                        >
                          {addrErrors.fullName.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="new-addr-phone"
                        className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                      >
                        Phone Number
                      </label>
                      <input
                        id="new-addr-phone"
                        type="tel"
                        placeholder="+91 98765 43210"
                        aria-invalid={Boolean(addrErrors.phone)}
                        aria-describedby={
                          addrErrors.phone ? "new-addr-phone-err" : undefined
                        }
                        {...registerAddr("phone")}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      {addrErrors.phone && (
                        <p
                          id="new-addr-phone-err"
                          role="alert"
                          className="mt-1 text-xs text-red-600"
                        >
                          {addrErrors.phone.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="new-addr-postal"
                        className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                      >
                        6-Digit PIN Code
                      </label>
                      <input
                        id="new-addr-postal"
                        type="text"
                        placeholder="560038"
                        aria-invalid={Boolean(addrErrors.postalCode)}
                        aria-describedby={
                          addrErrors.postalCode
                            ? "new-addr-postal-err"
                            : undefined
                        }
                        {...registerAddr("postalCode")}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      {addrErrors.postalCode && (
                        <p
                          id="new-addr-postal-err"
                          role="alert"
                          className="mt-1 text-xs text-red-600"
                        >
                          {addrErrors.postalCode.message}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="new-addr-street"
                        className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                      >
                        Street Address
                      </label>
                      <input
                        id="new-addr-street"
                        type="text"
                        placeholder="House no., building, street"
                        aria-invalid={Boolean(addrErrors.street)}
                        aria-describedby={
                          addrErrors.street ? "new-addr-street-err" : undefined
                        }
                        {...registerAddr("street")}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      {addrErrors.street && (
                        <p
                          id="new-addr-street-err"
                          role="alert"
                          className="mt-1 text-xs text-red-600"
                        >
                          {addrErrors.street.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="new-addr-city"
                        className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                      >
                        City
                      </label>
                      <input
                        id="new-addr-city"
                        type="text"
                        placeholder="Bengaluru"
                        aria-invalid={Boolean(addrErrors.city)}
                        aria-describedby={
                          addrErrors.city ? "new-addr-city-err" : undefined
                        }
                        {...registerAddr("city")}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      {addrErrors.city && (
                        <p
                          id="new-addr-city-err"
                          role="alert"
                          className="mt-1 text-xs text-red-600"
                        >
                          {addrErrors.city.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <label
                        htmlFor="new-addr-state"
                        className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                      >
                        State
                      </label>
                      <input
                        id="new-addr-state"
                        type="text"
                        placeholder="Karnataka"
                        aria-invalid={Boolean(addrErrors.state)}
                        aria-describedby={
                          addrErrors.state ? "new-addr-state-err" : undefined
                        }
                        {...registerAddr("state")}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      />
                      {addrErrors.state && (
                        <p
                          id="new-addr-state-err"
                          role="alert"
                          className="mt-1 text-xs text-red-600"
                        >
                          {addrErrors.state.message}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        disabled={isSavingAddress}
                        className="rounded-lg bg-[#FBBF24] px-5 py-2.5 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                      >
                        {isSavingAddress
                          ? "Saving..."
                          : "Save & Use This Address"}
                      </button>
                    </div>
                  </form>
                )}

                {/* Active Checkout Delivery Form */}
                <form
                  id="checkout-form"
                  onSubmit={handleSubmit(handlePlaceOrder, () => {
                    setValidationError(
                      "Please fix the highlighted delivery details."
                    );
                  })}
                  noValidate
                  className="mt-6 grid gap-4 border-t border-[#E4E4E7] pt-6 sm:grid-cols-2"
                >
                  <div>
                    <label
                      htmlFor="checkout-fullName"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      Customer Name
                    </label>
                    <input
                      id="checkout-fullName"
                      type="text"
                      placeholder="Full name for delivery"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? "checkout-fullName-error" : undefined
                      }
                      {...register("fullName", {
                        onChange: () => setSelectedAddressId(""),
                      })}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                        errors.fullName
                          ? "border-red-400 focus:border-red-500"
                          : "border-[#E4E4E7] focus:border-[#FBBF24]"
                      }`}
                    />
                    {errors.fullName && (
                      <p
                        id="checkout-fullName-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      Email Address
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      placeholder="you@example.com"
                      aria-invalid={Boolean(errors.customerEmail)}
                      aria-describedby={
                        errors.customerEmail
                          ? "checkout-email-error"
                          : undefined
                      }
                      {...register("customerEmail")}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                        errors.customerEmail
                          ? "border-red-400 focus:border-red-500"
                          : "border-[#E4E4E7] focus:border-[#FBBF24]"
                      }`}
                    />
                    {errors.customerEmail && (
                      <p
                        id="checkout-email-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.customerEmail.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      Phone Number
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={
                        errors.phone ? "checkout-phone-error" : undefined
                      }
                      {...register("phone", {
                        onChange: () => setSelectedAddressId(""),
                      })}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                        errors.phone
                          ? "border-red-400 focus:border-red-500"
                          : "border-[#E4E4E7] focus:border-[#FBBF24]"
                      }`}
                    />
                    {errors.phone && (
                      <p
                        id="checkout-phone-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.phone.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-postalCode"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      Postal / PIN Code
                    </label>
                    <input
                      id="checkout-postalCode"
                      type="text"
                      placeholder="6-digit PIN code"
                      aria-invalid={Boolean(errors.postalCode)}
                      aria-describedby={
                        errors.postalCode
                          ? "checkout-postalCode-error"
                          : undefined
                      }
                      {...register("postalCode", {
                        onChange: () => setSelectedAddressId(""),
                      })}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                        errors.postalCode
                          ? "border-red-400 focus:border-red-500"
                          : "border-[#E4E4E7] focus:border-[#FBBF24]"
                      }`}
                    />
                    {errors.postalCode && (
                      <p
                        id="checkout-postalCode-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.postalCode.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="checkout-street"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      Delivery Street Address
                    </label>
                    <input
                      id="checkout-street"
                      type="text"
                      placeholder="Apartment, house number, street, landmark"
                      aria-invalid={Boolean(errors.street)}
                      aria-describedby={
                        errors.street ? "checkout-street-error" : undefined
                      }
                      {...register("street", {
                        onChange: () => setSelectedAddressId(""),
                      })}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                        errors.street
                          ? "border-red-400 focus:border-red-500"
                          : "border-[#E4E4E7] focus:border-[#FBBF24]"
                      }`}
                    />
                    {errors.street && (
                      <p
                        id="checkout-street-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.street.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-city"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      City
                    </label>
                    <input
                      id="checkout-city"
                      type="text"
                      placeholder="City"
                      aria-invalid={Boolean(errors.city)}
                      aria-describedby={
                        errors.city ? "checkout-city-error" : undefined
                      }
                      {...register("city", {
                        onChange: () => setSelectedAddressId(""),
                      })}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                        errors.city
                          ? "border-red-400 focus:border-red-500"
                          : "border-[#E4E4E7] focus:border-[#FBBF24]"
                      }`}
                    />
                    {errors.city && (
                      <p
                        id="checkout-city-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.city.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-state"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      State
                    </label>
                    <input
                      id="checkout-state"
                      type="text"
                      placeholder="State"
                      aria-invalid={Boolean(errors.state)}
                      aria-describedby={
                        errors.state ? "checkout-state-error" : undefined
                      }
                      {...register("state", {
                        onChange: () => setSelectedAddressId(""),
                      })}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none ${
                        errors.state
                          ? "border-red-400 focus:border-red-500"
                          : "border-[#E4E4E7] focus:border-[#FBBF24]"
                      }`}
                    />
                    {errors.state && (
                      <p
                        id="checkout-state-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.state.message}
                      </p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="checkout-instructions"
                      className="mb-1.5 block text-xs font-semibold text-[#18181B]"
                    >
                      Delivery Instructions (Optional)
                    </label>
                    <textarea
                      id="checkout-instructions"
                      rows={2}
                      maxLength={300}
                      placeholder="Gate code, preferred delivery window, or leave with security"
                      aria-invalid={Boolean(errors.deliveryInstructions)}
                      aria-describedby={
                        errors.deliveryInstructions
                          ? "checkout-instructions-error"
                          : undefined
                      }
                      {...register("deliveryInstructions")}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                    />
                    {errors.deliveryInstructions && (
                      <p
                        id="checkout-instructions-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                      >
                        {errors.deliveryInstructions.message}
                      </p>
                    )}
                  </div>

                  {!selectedAddressId && (
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#71717A] sm:col-span-2">
                      <input
                        type="checkbox"
                        {...register("saveAddress")}
                        className="h-4 w-4 rounded accent-[#FBBF24]"
                      />
                      Save this delivery address to my account for future orders
                    </label>
                  )}
                </form>
              </section>

              {/* Payment Method (COD Only) */}
              <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <h2 className="text-lg font-bold text-[#18181B]">
                  2. Payment Method
                </h2>
                <div className="mt-4 flex items-start justify-between gap-4 rounded-xl border border-[#FBBF24] bg-amber-50/70 p-4">
                  <div>
                    <p className="text-sm font-bold text-[#18181B]">
                      Cash on Delivery (COD)
                    </p>
                    <p className="mt-1 text-xs text-[#71717A]">
                      Pay ₹{computedTotals.total.toLocaleString("en-IN")} in cash
                      when your package arrives at your doorstep. No card or
                      online payment details required.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-[#FBBF24] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-black">
                    COD Only
                  </span>
                </div>
              </section>

              {/* Verified Order Items */}
              <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#18181B]">
                    3. Order Items ({computedTotals.totalQuantity})
                  </h2>
                  <Link
                    href="/cart"
                    className="text-xs font-semibold text-amber-700 underline underline-offset-4 hover:text-[#18181B]"
                  >
                    Edit Cart
                  </Link>
                </div>

                <div className="mt-5 divide-y divide-[#E4E4E7]">
                  {items.map((item) => (
                    <div
                      key={`${item.productId}::${item.variant}`}
                      className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#F8F8F8]">
                        <SafeProductImage
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#18181B]">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#71717A]">
                          {item.variant || "Standard"} • Unit: ₹
                          {item.price.toLocaleString("en-IN")} × {item.quantity}
                        </p>
                        {item.stock <= 0 ? (
                          <p className="mt-0.5 text-xs font-semibold text-red-600">
                            Out of stock
                          </p>
                        ) : item.quantity > item.stock ? (
                          <p className="mt-0.5 text-xs font-semibold text-red-600">
                            Only {item.stock} available
                          </p>
                        ) : null}
                      </div>
                      <p className="text-sm font-bold text-[#18181B]">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Right Column: Totals & Submit */}
            <aside className="space-y-6">
              <section className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
                <h2 className="text-lg font-bold text-[#18181B]">
                  Order Summary
                </h2>

                <div className="mt-5 space-y-3 border-b border-[#E4E4E7] pb-5 text-sm">
                  <div className="flex items-center justify-between text-[#71717A]">
                    <span>
                      Subtotal ({computedTotals.totalQuantity}{" "}
                      {computedTotals.totalQuantity === 1 ? "item" : "items"})
                    </span>
                    <span className="font-semibold text-[#18181B]">
                      ₹{computedTotals.subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[#71717A]">
                    <span>Delivery Charge</span>
                    <span
                      className={`font-semibold ${
                        computedTotals.shipping === 0
                          ? "text-emerald-700"
                          : "text-[#18181B]"
                      }`}
                    >
                      {computedTotals.shipping === 0
                        ? "FREE"
                        : `₹${computedTotals.shipping.toLocaleString("en-IN")}`}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[#71717A]">
                    <span>Payment Mode</span>
                    <span className="font-semibold text-[#18181B]">
                      Cash on Delivery (COD)
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <span className="text-base font-bold text-[#18181B]">
                    Final Payable Amount
                  </span>
                  <span className="text-2xl font-bold text-[#18181B]">
                    ₹{computedTotals.total.toLocaleString("en-IN")}
                  </span>
                </div>

                <button
                  type="submit"
                  form="checkout-form"
                  disabled={
                    isSubmitting ||
                    isValidating ||
                    items.length === 0 ||
                    hasOutOfStockItem
                  }
                  className="mt-6 w-full rounded-xl bg-[#FBBF24] px-6 py-3.5 text-sm font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Placing COD Order..."
                    : `Place COD Order (₹${computedTotals.total.toLocaleString("en-IN")}) →`}
                </button>

                <p className="mt-3 text-center text-xs text-[#71717A]">
                  Stock, availability, and pricing are verified and locked on
                  the server when you place your order.
                </p>
              </section>

              <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6">
                <h3 className="font-bold text-[#18181B]">Need Assistance?</h3>
                <p className="mt-2 text-sm leading-6 text-[#71717A]">
                  Have questions about your order or delivery schedule? Our
                  support team is happy to help.
                </p>
                <Link
                  href="/contact"
                  className="mt-4 inline-block text-sm font-bold text-amber-700 underline underline-offset-4 hover:text-[#18181B]"
                >
                  Contact Us →
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
