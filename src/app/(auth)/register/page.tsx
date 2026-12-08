"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { registerSchema, type RegisterInput } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [statusError, setStatusError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  const onSubmit = async (values: RegisterInput) => {
    setStatusError("");
    setSuccessMessage("");

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
          confirmPassword: values.confirmPassword,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        fieldErrors?: Partial<Record<keyof RegisterInput, string>>;
      };

      if (!response.ok) {
        if (data.fieldErrors) {
          for (const [key, msg] of Object.entries(data.fieldErrors)) {
            if (msg) {
              setError(key as keyof RegisterInput, {
                type: "server",
                message: msg,
              });
            }
          }
        }
        setStatusError(
          data.error ?? "Unable to create your account. Please try again."
        );
        return;
      }

      setSuccessMessage("Account created successfully. Redirecting to sign in...");
      router.push("/login?registered=1");
    } catch {
      setStatusError("Network error while creating your account. Please retry.");
    }
  };

  return (
    <main className="grid min-h-screen bg-white lg:h-screen lg:grid-cols-2 lg:overflow-hidden">
      {/* LEFT: IMAGE SECTION */}
      <section className="relative hidden min-h-screen overflow-hidden bg-zinc-950 text-white lg:block">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=85')",
          }}
        />

        <div className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

        <div className="relative z-10 flex min-h-screen flex-col justify-between p-14">
          <Link
            href="/"
            className="w-fit text-3xl font-black tracking-[5px]"
          >
            NOVA<span className="text-amber-400">.</span>
          </Link>

          <div className="max-w-xl pb-10">
            <p className="mb-5 text-xs font-bold uppercase tracking-[4px] text-amber-400">
              Become a Member
            </p>

            <h1 className="text-5xl font-bold leading-tight xl:text-6xl">
              A better way to discover what you love.
            </h1>

            <p className="mt-6 max-w-md text-base leading-8 text-zinc-200">
              Join NOVA and explore carefully selected products, exclusive
              collections, and a shopping experience made around you.
            </p>

            <div className="mt-10 flex gap-3">
              <span className="h-1.5 w-12 rounded-full bg-amber-400" />
              <span className="h-1.5 w-5 rounded-full bg-white/40" />
              <span className="h-1.5 w-5 rounded-full bg-white/40" />
            </div>
          </div>

          <p className="text-xs text-white/60">
            © 2026 NOVA Store. All rights reserved.
          </p>
        </div>
      </section>

      {/* RIGHT: REGISTER FORM */}
      <section className="flex items-center justify-center overflow-y-auto px-5 py-6 sm:px-10">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="text-2xl font-black tracking-[4px] text-[#18181B] lg:hidden"
          >
            NOVA<span className="text-[#FBBF24]">.</span>
          </Link>

          <div className="mt-4 lg:mt-0">
            <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Create Your Account
            </p>

            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#18181B]">
              Join NOVA.
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#71717A]">
              Create an account and start exploring our collections.
            </p>
          </div>

          {statusError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
            >
              {statusError}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-xs font-medium text-[#18181B]"
            >
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-3.5">
            {/* Full Name */}
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-sm font-semibold text-[#18181B]"
              >
                Full Name
              </label>

              <input
                id="name"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "reg-name-error" : undefined}
                {...register("name")}
                className={`h-11 w-full rounded-xl border bg-[#F8F8F8] px-4 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:bg-white ${
                  errors.name
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#E4E4E7] focus:border-[#FBBF24]"
                }`}
              />
              {errors.name && (
                <p
                  id="reg-name-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-semibold text-[#18181B]"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "reg-email-error" : undefined}
                {...register("email")}
                className={`h-11 w-full rounded-xl border bg-[#F8F8F8] px-4 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:bg-white ${
                  errors.email
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#E4E4E7] focus:border-[#FBBF24]"
                }`}
              />
              {errors.email && (
                <p
                  id="reg-email-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-semibold text-[#18181B]"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 characters (letters & numbers)"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password ? "reg-password-error" : undefined
                  }
                  {...register("password")}
                  className={`h-11 w-full rounded-xl border bg-[#F8F8F8] px-4 pr-20 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:bg-white ${
                    errors.password
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#71717A] hover:text-[#18181B]"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
              {errors.password && (
                <p
                  id="reg-password-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1.5 block text-sm font-semibold text-[#18181B]"
              >
                Confirm Password
              </label>

              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? "reg-confirm-error" : undefined
                  }
                  {...register("confirmPassword")}
                  className={`h-11 w-full rounded-xl border bg-[#F8F8F8] px-4 pr-20 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:bg-white ${
                    errors.confirmPassword
                      ? "border-red-400 focus:border-red-500"
                      : "border-[#E4E4E7] focus:border-[#FBBF24]"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#71717A] hover:text-[#18181B]"
                >
                  {showConfirmPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
              {errors.confirmPassword && (
                <p
                  id="reg-confirm-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            {/* Terms */}
            <div className="pt-1">
              <div className="flex items-start gap-3">
                <input
                  id="terms"
                  type="checkbox"
                  aria-invalid={Boolean(errors.terms)}
                  aria-describedby={errors.terms ? "reg-terms-error" : undefined}
                  {...register("terms")}
                  className="mt-1 h-4 w-4 accent-[#FBBF24]"
                />

                <label
                  htmlFor="terms"
                  className="text-xs leading-6 text-[#71717A]"
                >
                  I agree to the{" "}
                  <Link
                    href="/terms"
                    className="font-semibold text-[#18181B] underline decoration-[#FBBF24] underline-offset-4"
                  >
                    Terms &amp; Conditions
                  </Link>{" "}
                  and Privacy Policy.
                </label>
              </div>
              {errors.terms && (
                <p
                  id="reg-terms-error"
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-600"
                >
                  {errors.terms.message}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full rounded-xl bg-[#FBBF24] text-sm font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Creating account..." : "Create Account →"}
            </button>
          </form>

          {/* Login Link */}
          <p className="mt-4 text-center text-sm text-[#71717A]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-[#18181B] underline decoration-[#FBBF24] decoration-2 underline-offset-4"
            >
              Sign In
            </Link>
          </p>

          <Link
            href="/"
            className="mt-3 block text-center text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
          >
            ← Back to NOVA Store
          </Link>
        </div>
      </section>
    </main>
  );
}
