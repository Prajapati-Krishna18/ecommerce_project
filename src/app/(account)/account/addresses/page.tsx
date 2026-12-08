"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { SavedAddressDTO } from "@/lib/orders-service";
import { addressSchema, type AddressFormInput } from "@/lib/validation";

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<SavedAddressDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormInput>({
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

  useEffect(() => {
    let cancelled = false;

    async function loadAddresses() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/account/addresses", {
          cache: "no-store",
        });
        const payload = (await res.json().catch(() => null)) as {
          addresses?: SavedAddressDTO[];
          error?: string;
        } | null;

        if (!cancelled) {
          if (!res.ok || !payload) {
            setErrorMessage(
              payload?.error ?? "Unable to load saved addresses."
            );
          } else {
            setAddresses(payload.addresses ?? []);
          }
        }
      } catch {
        if (!cancelled) {
          setErrorMessage("Network error while loading addresses.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadAddresses();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(values: AddressFormInput) {
    setMessage("");
    setErrorMessage("");

    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          country: values.country || "India",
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
              setError(key as keyof AddressFormInput, {
                type: "server",
                message: msg,
              });
            }
          }
        }
        setErrorMessage(payload?.error ?? "Unable to save address.");
        return;
      }

      setAddresses(payload.addresses);
      reset();
      setShowForm(false);
      setMessage("New address saved to your account.");
    } catch {
      setErrorMessage("Network error while saving address.");
    }
  }

  async function handleDelete(addressId: string) {
    if (mutatingId) return;
    setMutatingId(addressId);
    setMessage("");
    setErrorMessage("");

    try {
      const res = await fetch(
        `/api/account/addresses?id=${encodeURIComponent(addressId)}`,
        { method: "DELETE" }
      );
      const payload = (await res.json().catch(() => null)) as {
        addresses?: SavedAddressDTO[];
        error?: string;
      } | null;

      if (!res.ok || !payload?.addresses) {
        setErrorMessage(payload?.error ?? "Unable to delete address.");
        return;
      }

      setAddresses(payload.addresses);
      setMessage("Address removed successfully.");
    } catch {
      setErrorMessage("Network error while deleting address.");
    } finally {
      setMutatingId(null);
    }
  }

  async function handleSetDefault(addressId: string) {
    if (mutatingId) return;
    setMutatingId(addressId);
    setMessage("");
    setErrorMessage("");

    try {
      const res = await fetch("/api/account/addresses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addressId }),
      });

      const payload = (await res.json().catch(() => null)) as {
        addresses?: SavedAddressDTO[];
        error?: string;
      } | null;

      if (!res.ok || !payload?.addresses) {
        setErrorMessage(payload?.error ?? "Unable to update default address.");
        return;
      }

      setAddresses(payload.addresses);
      setMessage("Default delivery address updated.");
    } catch {
      setErrorMessage("Network error while updating default address.");
    } finally {
      setMutatingId(null);
    }
  }

  const defaultAddr = addresses.find((address) => address.isDefault);

  return (
    <main className="w-full bg-white text-[#18181B]">
      <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8">
        <div className="mb-10">
          <Link
            href="/account"
            className="text-sm font-semibold text-[#71717A] transition hover:text-[#18181B]"
          >
            ← Back to Account
          </Link>

          <p className="mt-8 text-xs font-bold uppercase tracking-[3px] text-amber-600">
            Delivery Settings
          </p>

          <h1 className="mt-3 text-3xl font-bold text-[#18181B] sm:text-4xl">
            Saved Addresses<span className="text-[#FBBF24]">.</span>
          </h1>

          <p className="mt-3 text-sm text-[#71717A]">
            Manage your delivery locations for faster checkout.
          </p>
        </div>

        {/* Summary */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
            <p className="text-sm text-[#71717A]">Saved Addresses</p>
            <h2 className="mt-2 text-3xl font-bold text-[#18181B]">
              {addresses.length}
            </h2>
          </div>

          <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
            <p className="text-sm text-[#71717A]">Default Address</p>
            <h2 className="mt-2 text-xl font-bold text-[#18181B]">
              {defaultAddr
                ? `${defaultAddr.label} (${defaultAddr.city})`
                : "Not set"}
            </h2>
          </div>
        </div>

        {/* Controls */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#18181B]">Your Addresses</h2>
            <p className="mt-1 text-sm text-[#71717A]">
              Saved addresses are available automatically during checkout.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowForm((prev) => !prev);
              setMessage("");
              setErrorMessage("");
            }}
            className="rounded-full bg-[#FBBF24] px-6 py-3 text-sm font-bold text-black transition hover:bg-amber-300"
          >
            {showForm ? "Close Form" : "+ Add New Address"}
          </button>
        </div>

        {message && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700"
          >
            {message}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="mb-8 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 sm:p-8"
          >
            <h2 className="mb-6 text-xl font-bold text-[#18181B]">
              Add New Address
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="addr-fullName"
                  className="mb-2 block text-xs font-semibold text-[#18181B]"
                >
                  Full Name
                </label>
                <input
                  id="addr-fullName"
                  placeholder="Enter recipient name"
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={
                    errors.fullName ? "addr-fullName-error" : undefined
                  }
                  {...register("fullName")}
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#18181B] outline-none ${
                    errors.fullName
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.fullName && (
                  <p
                    id="addr-fullName-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="addr-phone"
                  className="mb-2 block text-xs font-semibold text-[#18181B]"
                >
                  Phone Number
                </label>
                <input
                  id="addr-phone"
                  placeholder="+91 98765 43210"
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={
                    errors.phone ? "addr-phone-error" : undefined
                  }
                  {...register("phone")}
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#18181B] outline-none ${
                    errors.phone
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.phone && (
                  <p
                    id="addr-phone-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="addr-street"
                  className="mb-2 block text-xs font-semibold text-[#18181B]"
                >
                  Street Address
                </label>
                <input
                  id="addr-street"
                  placeholder="House number, street, area"
                  aria-invalid={Boolean(errors.street)}
                  aria-describedby={
                    errors.street ? "addr-street-error" : undefined
                  }
                  {...register("street")}
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#18181B] outline-none ${
                    errors.street
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.street && (
                  <p
                    id="addr-street-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.street.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="addr-city"
                  className="mb-2 block text-xs font-semibold text-[#18181B]"
                >
                  City
                </label>
                <input
                  id="addr-city"
                  placeholder="Enter city"
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={errors.city ? "addr-city-error" : undefined}
                  {...register("city")}
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#18181B] outline-none ${
                    errors.city
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.city && (
                  <p
                    id="addr-city-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.city.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="addr-state"
                  className="mb-2 block text-xs font-semibold text-[#18181B]"
                >
                  State
                </label>
                <input
                  id="addr-state"
                  placeholder="Enter state"
                  aria-invalid={Boolean(errors.state)}
                  aria-describedby={
                    errors.state ? "addr-state-error" : undefined
                  }
                  {...register("state")}
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#18181B] outline-none ${
                    errors.state
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.state && (
                  <p
                    id="addr-state-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.state.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="addr-postalCode"
                  className="mb-2 block text-xs font-semibold text-[#18181B]"
                >
                  6-Digit PIN Code
                </label>
                <input
                  id="addr-postalCode"
                  placeholder="560038"
                  aria-invalid={Boolean(errors.postalCode)}
                  aria-describedby={
                    errors.postalCode ? "addr-postalCode-error" : undefined
                  }
                  {...register("postalCode")}
                  className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#18181B] outline-none ${
                    errors.postalCode
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />
                {errors.postalCode && (
                  <p
                    id="addr-postalCode-error"
                    role="alert"
                    className="mt-1 text-xs font-medium text-red-600"
                  >
                    {errors.postalCode.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="addr-label"
                  className="mb-2 block text-xs font-semibold text-[#18181B]"
                >
                  Address Label
                </label>
                <select
                  id="addr-label"
                  {...register("label")}
                  className="w-full rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-sm text-[#18181B] outline-none focus:border-[#FBBF24]"
                >
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full bg-[#FBBF24] px-7 py-3 text-sm font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
              >
                {isSubmitting ? "Saving..." : "Save Address"}
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setShowForm(false);
                  reset();
                }}
                className="rounded-full border border-[#E4E4E7] bg-white px-7 py-3 text-sm font-bold text-[#18181B] hover:bg-zinc-100 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[1, 2].map((item) => (
              <div
                key={item}
                className="h-44 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]"
              />
            ))}
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-10 text-center">
            <h3 className="text-lg font-bold text-[#18181B]">
              No saved addresses yet
            </h3>
            <p className="mt-2 text-sm text-[#71717A]">
              Add a delivery address here or directly during checkout.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {addresses.map((address) => {
              const isMutating = mutatingId === address.id;
              return (
                <article
                  key={address.id}
                  className={`rounded-2xl border p-6 ${
                    address.isDefault
                      ? "border-[#FBBF24] bg-amber-50/50"
                      : "border-[#E4E4E7] bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[#18181B]">
                      {address.label}
                    </span>
                    {address.isDefault && (
                      <span className="rounded-full bg-[#FBBF24] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-black">
                        Default
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 font-bold text-[#18181B]">
                    {address.fullName}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-[#71717A]">
                    {address.street}
                    <br />
                    {address.city}, {address.state} - {address.postalCode}
                  </p>
                  <p className="mt-2 text-xs font-semibold text-[#18181B]">
                    Phone: {address.phone}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-3 border-t border-[#E4E4E7] pt-4">
                    {!address.isDefault && (
                      <button
                        type="button"
                        disabled={Boolean(mutatingId)}
                        onClick={() => handleSetDefault(address.id)}
                        className="text-xs font-bold text-amber-700 underline underline-offset-4 hover:text-[#18181B] disabled:opacity-50"
                      >
                        {isMutating ? "Updating..." : "Set as Default"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={Boolean(mutatingId)}
                      onClick={() => handleDelete(address.id)}
                      className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                    >
                      {isMutating ? "Removing..." : "Remove"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
