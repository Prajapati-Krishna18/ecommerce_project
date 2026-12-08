"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type ProfileData = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  provider: string;
  createdAt: string;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
  }>({});
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      try {
        const res = await fetch("/api/account/profile", {
          cache: "no-store",
        });
        const payload = (await res.json().catch(() => null)) as {
          profile?: ProfileData;
          error?: string;
        } | null;

        if (!cancelled) {
          if (!res.ok || !payload?.profile) {
            setErrorMessage(
              payload?.error ?? "Unable to load your profile details."
            );
          } else {
            setProfile(payload.profile);
            setName(payload.profile.name);
            setPhone(payload.profile.phone);
          }
        }
      } catch {
        if (!cancelled) {
          setErrorMessage("Network error while loading profile.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const nextErrors: { name?: string; phone?: string } = {};

    if (!cleanName || cleanName.length < 2 || cleanName.length > 80) {
      nextErrors.name = "Full name must be between 2 and 80 characters.";
    }

    if (cleanPhone) {
      const digits = cleanPhone.replace(/\D/g, "");
      if (
        !/^\+?[0-9\s\-()]{7,20}$/.test(cleanPhone) ||
        digits.length < 7 ||
        digits.length > 15
      ) {
        nextErrors.phone = "Please enter a valid phone number (7–15 digits).";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    setFieldErrors({});
    setErrorMessage("");
    setMessage("");

    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        profile?: ProfileData;
        error?: string;
        fieldErrors?: { name?: string; phone?: string };
      } | null;

      if (!res.ok || !payload?.profile) {
        if (payload?.fieldErrors) setFieldErrors(payload.fieldErrors);
        setErrorMessage(payload?.error ?? "Unable to update profile.");
        return;
      }

      setProfile(payload.profile);
      setName(payload.profile.name);
      setPhone(payload.profile.phone);
      setIsEditing(false);
      setMessage("Profile updated in your NOVA Store account.");
    } catch {
      setErrorMessage("Network error while saving your profile.");
    } finally {
      setIsSaving(false);
    }
  }

  const initial = (profile?.name ?? name).trim().charAt(0).toUpperCase() || "N";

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
            Personal Settings
          </p>

          <h1 className="mt-3 text-3xl font-bold text-[#18181B] sm:text-4xl">
            My Profile<span className="text-[#FBBF24]">.</span>
          </h1>

          <p className="mt-3 text-sm text-[#71717A]">
            Manage your personal information and contact preferences.
          </p>
        </div>

        {isLoading ? (
          <div className="h-72 animate-pulse rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8]" />
        ) : (
          <>
            <section className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white">
              {/* Profile Header */}
              <div className="flex flex-wrap items-center justify-between gap-5 border-b border-[#E4E4E7] p-6 sm:p-8">
                <div className="flex items-center gap-5">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FBBF24] text-3xl font-bold text-black">
                    {initial}
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-[#18181B]">
                      {profile?.name ?? "Customer"}
                    </h2>
                    <p className="mt-1 text-sm text-[#71717A]">
                      {profile?.email}
                    </p>
                    <p className="mt-2 text-xs font-medium text-emerald-700">
                      ● Active Account ({profile?.provider ?? "credentials"})
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (isEditing && profile) {
                      setName(profile.name);
                      setPhone(profile.phone);
                      setFieldErrors({});
                    }
                    setIsEditing((prev) => !prev);
                    setMessage("");
                    setErrorMessage("");
                  }}
                  className="rounded-full border border-[#E4E4E7] bg-white px-6 py-2.5 text-sm font-bold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
                >
                  {isEditing ? "Cancel Editing" : "Edit Profile"}
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="p-6 sm:p-8">
                <div className="mb-7">
                  <h3 className="text-lg font-bold text-[#18181B]">
                    Personal Information
                  </h3>
                  <p className="mt-1 text-sm text-[#71717A]">
                    Your verified name and phone number are used during checkout.
                  </p>
                </div>

                {message && (
                  <div
                    role="status"
                    className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"
                  >
                    {message}
                  </div>
                )}

                {errorMessage && (
                  <div
                    role="alert"
                    className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                  >
                    {errorMessage}
                  </div>
                )}

                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="profile-name"
                      className="mb-2 block text-sm font-semibold text-[#18181B]"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      disabled={!isEditing}
                      required
                      className="w-full rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3 text-sm text-[#18181B] outline-none transition focus:border-[#FBBF24] focus:bg-white disabled:cursor-not-allowed disabled:opacity-75"
                    />
                    {fieldErrors.name && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="profile-email"
                      className="mb-2 block text-sm font-semibold text-[#18181B]"
                    >
                      Email Address
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      value={profile?.email ?? ""}
                      disabled
                      className="w-full rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3 text-sm text-[#71717A] outline-none disabled:cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="mb-2 block text-sm font-semibold text-[#18181B]"
                    >
                      Phone Number
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setFieldErrors((prev) => ({
                          ...prev,
                          phone: undefined,
                        }));
                      }}
                      disabled={!isEditing}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3 text-sm text-[#18181B] outline-none transition focus:border-[#FBBF24] focus:bg-white disabled:cursor-not-allowed disabled:opacity-75"
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-[#18181B]">
                      Member Since
                    </label>
                    <input
                      type="text"
                      value={
                        profile?.createdAt
                          ? new Date(profile.createdAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )
                          : "Active Member"
                      }
                      disabled
                      className="w-full rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] px-4 py-3 text-sm text-[#71717A] outline-none disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-8 flex flex-wrap gap-3 border-t border-[#E4E4E7] pt-6">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="rounded-full bg-[#FBBF24] px-7 py-3 text-sm font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
                    >
                      {isSaving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        if (profile) {
                          setName(profile.name);
                          setPhone(profile.phone);
                        }
                        setIsEditing(false);
                        setFieldErrors({});
                        setMessage("");
                        setErrorMessage("");
                      }}
                      className="rounded-full border border-[#E4E4E7] bg-white px-7 py-3 text-sm font-bold text-[#18181B] hover:bg-[#F8F8F8]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </form>
            </section>

            {/* Account Details */}
            <section className="mt-7 rounded-2xl border border-[#E4E4E7] bg-[#F8F8F8] p-6 sm:p-8">
              <h3 className="text-lg font-bold text-[#18181B]">
                Account Information
              </h3>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#71717A]">Role</p>
                  <p className="mt-1.5 text-sm font-semibold text-[#18181B]">
                    {profile?.role ?? "USER"} Account
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A]">Account Status</p>
                  <p className="mt-1.5 text-sm font-semibold text-emerald-700">
                    Active
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
