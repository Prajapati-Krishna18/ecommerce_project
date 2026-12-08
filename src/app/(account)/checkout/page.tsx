"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import EmptyState from "@/components/store/empty-state";
import SafeProductImage from "@/components/store/safe-product-image";
import { CartSkeleton } from "@/components/store/store-skeletons";
import type { OrderDTO, SavedAddressDTO } from "@/lib/orders-service";
import { calculateCartTotals } from "@/lib/pricing";
import { useCartStore, type CartItem } from "@/lib/stores/cart.store";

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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const items = useCartStore((state) => state.items);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const setItems = useCartStore((state) => state.setItems);
  const clearCart = useCartStore((state) => state.clearCart);

  const [savedAddresses, setSavedAddresses] = useState<SavedAddressDTO[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [showNewAddressModalForm, setShowNewAddressModalForm] = useState(false);

  // Checkout customer + delivery form state
  const [fullName, setFullName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [saveAddressToAccount, setSaveAddressToAccount] = useState(false);

  // New saved address inline form state
  const [newAddrLabel, setNewAddrLabel] = useState("Home");
  const [newAddrFullName, setNewAddrFullName] = useState("");
  const [newAddrPhone, setNewAddrPhone] = useState("");
  const [newAddrStreet, setNewAddrStreet] = useState("");
  const [newAddrCity, setNewAddrCity] = useState("");
  const [newAddrState, setNewAddrState] = useState("");
  const [newAddrPostalCode, setNewAddrPostalCode] = useState("");
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(true);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [validationError, setValidationError] = useState("");
  const [serverTotals, setServerTotals] = useState<{
    subtotal: number;
    shipping: number;
    total: number;
    totalQuantity: number;
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderDTO | null>(null);

  // One stable key per checkout attempt prevents accidental duplicate submissions
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());
  const isSubmittingRef = useRef(false);

  const applySavedAddress = (addr: SavedAddressDTO) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setStreet(addr.street);
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postalCode);
    setFieldErrors({});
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
              setCustomerEmail((prev) => prev || addrPayload.user?.email || "");
              setFullName((prev) => prev || addrPayload.user?.name || "");
              setPhone((prev) => prev || addrPayload.user?.phone || "");
            }

            if (loadedAddresses.length > 0) {
              const preferred =
                loadedAddresses.find((a) => a.isDefault) ?? loadedAddresses[0];
              setSelectedAddressId(preferred.id);
              setFullName(preferred.fullName);
              setPhone(preferred.phone);
              setStreet(preferred.street);
              setCity(preferred.city);
              setStateName(preferred.state);
              setPostalCode(preferred.postalCode);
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
  }, [hasHydrated, setItems]);

  if (!hasHydrated || (isValidating && !confirmedOrder && items.length > 0)) {
    return <CartSkeleton />;
  }

  const computedTotals = serverTotals ?? calculateCartTotals(items);
  const hasOutOfStockItem = items.some(
    (item) => item.stock <= 0 || item.quantity > item.stock
  );

  const validateClientForm = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errors.fullName = "Customer full name must be at least 2 characters.";
    }
    if (!customerEmail.trim() || !EMAIL_PATTERN.test(customerEmail.trim())) {
      errors.customerEmail = "Please enter a valid email address.";
    }
    const phoneDigits = phone.replace(/\D/g, "");
    if (
      !phone.trim() ||
      !/^\+?[0-9\s\-()]{10,18}$/.test(phone.trim()) ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 15
    ) {
      errors.phone = "Please enter a valid 10 to 15 digit phone number.";
    }
    if (!street.trim() || street.trim().length < 5) {
      errors.street = "Please enter a complete street address (min 5 chars).";
    }
    if (!city.trim() || city.trim().length < 2) {
      errors.city = "City is required.";
    }
    if (!stateName.trim() || stateName.trim().length < 2) {
      errors.state = "State is required.";
    }
    if (!/^\d{6}$/.test(postalCode.trim())) {
      errors.postalCode = "Please enter a valid 6-digit PIN / postal code.";
    }
    return errors;
  };

  const handleSaveNewAccountAddress = async (
    e: FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setValidationError("");
    setIsSavingAddress(true);

    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: newAddrLabel,
          fullName: newAddrFullName,
          phone: newAddrPhone,
          street: newAddrStreet,
          city: newAddrCity,
          state: newAddrState,
          postalCode: newAddrPostalCode,
          country: "India",
          isDefault: savedAddresses.length === 0,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        addresses?: SavedAddressDTO[];
        error?: string;
      } | null;

      if (!res.ok || !payload?.addresses) {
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
      setNewAddrFullName("");
      setNewAddrPhone("");
      setNewAddrStreet("");
      setNewAddrCity("");
      setNewAddrState("");
      setNewAddrPostalCode("");
    } catch {
      setValidationError("Network error while saving your address.");
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handlePlaceOrder = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmittingRef.current || items.length === 0 || hasOutOfStockItem) {
      return;
    }

    const clientErrors = validateClientForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setValidationError(
        Object.values(clientErrors)[0] ??
          "Please fix the highlighted delivery details."
      );
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setValidationError("");
    setFieldErrors({});

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentMethod: "COD",
          idempotencyKey: idempotencyKeyRef.current,
          saveAddress: saveAddressToAccount && !selectedAddressId,
          deliveryInstructions: deliveryInstructions.trim(),
          shippingAddress: {
            fullName: fullName.trim(),
            customerEmail: customerEmail.trim(),
            phone: phone.trim(),
            street: street.trim(),
            city: city.trim(),
            state: stateName.trim(),
            postalCode: postalCode.trim(),
            country: "India",
          },
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        order?: OrderDTO;
        error?: string;
        fieldErrors?: Record<string, string>;
      } | null;

      if (!res.ok || !payload?.order) {
        if (payload?.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        setValidationError(
          payload?.error ?? "Unable to place your order. Please try again."
        );
        // Generate a fresh key if the server rejected this attempt for validation/stock
        idempotencyKeyRef.current = createIdempotencyKey();
        return;
      }

      setConfirmedOrder(payload.order);
      clearCart();
    } catch {
      setValidationError(
        "Network error while submitting your order. Please retry safely."
      );
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="w-full bg-white text-[#18181B]">
        <div className="mx-auto max-w-3xl px-5 py-14 lg:px-8">
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-8 shadow-sm sm:p-10">
            <span className="inline-flex rounded-full border border-[#FBBF24] bg-amber-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
              Cash on Delivery Order Placed
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#18181B]">
              Thank you for your order
            </h1>
            <p className="mt-2 text-sm text-[#71717A]">
              Order{" "}
              <span className="font-semibold text-[#18181B]">
                {confirmedOrder.orderNumber}
              </span>{" "}
              has been saved with status{" "}
              <span className="font-semibold text-amber-700">
                {confirmedOrder.orderStatus}
              </span>{" "}
              and Cash on Delivery payment.
            </p>

            <div className="mt-8 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
                Delivery Snapshot
              </h2>
              <p className="mt-2 text-sm font-semibold text-[#18181B]">
                {confirmedOrder.shippingAddress.fullName}
              </p>
              <p className="mt-1 text-sm text-[#71717A]">
                {confirmedOrder.shippingAddress.street},{" "}
                {confirmedOrder.shippingAddress.city},{" "}
                {confirmedOrder.shippingAddress.state} -{" "}
                {confirmedOrder.shippingAddress.postalCode}
              </p>
              <p className="mt-1 text-xs text-[#71717A]">
                Phone: {confirmedOrder.shippingAddress.phone}
                {confirmedOrder.customerEmail
                  ? ` • Email: ${confirmedOrder.customerEmail}`
                  : ""}
              </p>
              {confirmedOrder.deliveryInstructions && (
                <p className="mt-2 text-xs text-[#71717A]">
                  Instructions: {confirmedOrder.deliveryInstructions}
                </p>
              )}
            </div>

            <div className="mt-6 space-y-3 border-t border-[#E4E4E7] pt-6">
              {confirmedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F8F8F8]">
                      <SafeProductImage
                        src={item.productImage}
                        alt={item.productName}
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                    <div>
                      <p className="font-medium text-[#18181B]">
                        {item.productName}
                      </p>
                      <p className="text-xs text-[#71717A]">
                        {item.variant} • ₹{item.price.toLocaleString("en-IN")} ×{" "}
                        {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold text-[#18181B]">
                    ₹{item.itemSubtotal.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}

              <div className="space-y-2 border-t border-[#E4E4E7] pt-4 text-sm">
                <div className="flex justify-between text-[#71717A]">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#18181B]">
                    ₹{confirmedOrder.subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between text-[#71717A]">
                  <span>Delivery Charge</span>
                  <span className="font-medium text-[#18181B]">
                    {confirmedOrder.shippingCharge === 0
                      ? "FREE"
                      : `₹${confirmedOrder.shippingCharge.toLocaleString("en-IN")}`}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[#E4E4E7] pt-3 text-base font-bold text-[#18181B]">
                  <span>Total Payable on Delivery (COD)</span>
                  <span>₹{confirmedOrder.total.toLocaleString("en-IN")}</span>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={`/orders/${confirmedOrder.id}`}
                className="rounded-lg bg-[#FBBF24] px-6 py-3 text-sm font-bold text-black transition hover:bg-amber-300"
              >
                View Order Details →
              </Link>
              <Link
                href="/orders"
                className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
              >
                Order History
              </Link>
              <Link
                href="/products"
                className="rounded-lg border border-[#E4E4E7] bg-white px-6 py-3 text-sm font-semibold text-[#71717A] transition hover:text-[#18181B]"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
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
                    onSubmit={handleSaveNewAccountAddress}
                    className="mt-5 grid gap-4 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-5 sm:grid-cols-2"
                  >
                    <p className="text-sm font-bold text-[#18181B] sm:col-span-2">
                      Save New Address to Account
                    </p>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#18181B]">
                        Address Label
                      </label>
                      <input
                        type="text"
                        value={newAddrLabel}
                        onChange={(e) => setNewAddrLabel(e.target.value)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                        placeholder="Home / Work"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#18181B]">
                        Recipient Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddrFullName}
                        onChange={(e) => setNewAddrFullName(e.target.value)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                        placeholder="Full name"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#18181B]">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={newAddrPhone}
                        onChange={(e) => setNewAddrPhone(e.target.value)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#18181B]">
                        6-Digit PIN Code
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddrPostalCode}
                        onChange={(e) => setNewAddrPostalCode(e.target.value)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                        placeholder="560038"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-semibold text-[#18181B]">
                        Street Address
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddrStreet}
                        onChange={(e) => setNewAddrStreet(e.target.value)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                        placeholder="House no., building, street"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#18181B]">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddrCity}
                        onChange={(e) => setNewAddrCity(e.target.value)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                        placeholder="Bengaluru"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#18181B]">
                        State
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddrState}
                        onChange={(e) => setNewAddrState(e.target.value)}
                        className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                        placeholder="Karnataka"
                      />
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
                  onSubmit={handlePlaceOrder}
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
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setSelectedAddressId("");
                      }}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="Full name for delivery"
                    />
                    {fieldErrors.fullName && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.fullName}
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
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="you@example.com"
                    />
                    {fieldErrors.customerEmail && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.customerEmail}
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
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setSelectedAddressId("");
                      }}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="+91 98765 43210"
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.phone}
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
                      required
                      value={postalCode}
                      onChange={(e) => {
                        setPostalCode(e.target.value);
                        setSelectedAddressId("");
                      }}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="6-digit PIN code"
                    />
                    {fieldErrors.postalCode && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.postalCode}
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
                      required
                      value={street}
                      onChange={(e) => {
                        setStreet(e.target.value);
                        setSelectedAddressId("");
                      }}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="Apartment, house number, street, landmark"
                    />
                    {fieldErrors.street && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.street}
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
                      required
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        setSelectedAddressId("");
                      }}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="City"
                    />
                    {fieldErrors.city && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.city}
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
                      required
                      value={stateName}
                      onChange={(e) => {
                        setStateName(e.target.value);
                        setSelectedAddressId("");
                      }}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="State"
                    />
                    {fieldErrors.state && (
                      <p className="mt-1 text-xs text-red-600">
                        {fieldErrors.state}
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
                      value={deliveryInstructions}
                      onChange={(e) => setDeliveryInstructions(e.target.value)}
                      className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                      placeholder="Gate code, preferred delivery window, or leave with security"
                    />
                  </div>

                  {!selectedAddressId && (
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#71717A] sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={saveAddressToAccount}
                        onChange={(e) =>
                          setSaveAddressToAccount(e.target.checked)
                        }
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
