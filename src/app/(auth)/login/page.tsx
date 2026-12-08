"use client";

import {
  Suspense,
  useActionState,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  loginWithCredentialsAction,
  loginWithGoogleAction,
  type GoogleLoginState,
  type LoginActionState,
} from "@/actions/auth.action";

const slides = [
  {
    eyebrow: "WELCOME TO NOVA",
    title: "Good things are waiting for you.",
    description:
      "Discover thoughtful products, explore new collections, and make everyday living a little more special.",
    image:
      "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1800&q=85",
  },
  {
    eyebrow: "CURATED FOR YOU",
    title: "Style that speaks without words.",
    description:
      "Explore timeless fashion, carefully selected essentials, and pieces that express your personality.",
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=85",
  },
  {
    eyebrow: "EVERYDAY LIVING",
    title: "Make every moment beautiful.",
    description:
      "Find beautiful details and thoughtful essentials that bring comfort and character into your everyday life.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1800&q=85",
  },
  {
    eyebrow: "DISCOVER SOMETHING NEW",
    title: "Your next favourite is here.",
    description:
      "From everyday essentials to standout pieces, find something worth bringing home.",
    image:
      "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1800&q=85",
  },
];

const initialLoginState: LoginActionState = {};
const initialGoogleState: GoogleLoginState = {};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  AccountInactive:
    "Your account is inactive. Please contact support for assistance.",
  OAuthEmailMissing:
    "Unable to retrieve an email address from your Google account.",
  EmailNotVerified: "Please verify your Google email address before signing in.",
  OAuthAccountNotLinked:
    "An account already exists with this email using another sign-in method.",
  Configuration: "Authentication configuration is incomplete.",
  AccessDenied: "Access denied. Please contact support if this continues.",
};

function LoginContent() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/account";
  const registered = searchParams.get("registered") === "1";
  const urlError = searchParams.get("error") ?? "";

  const [showPassword, setShowPassword] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [clientErrors, setClientErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const [loginState, loginFormAction, isLoginPending] = useActionState(
    loginWithCredentialsAction,
    initialLoginState
  );

  const [googleState, googleFormAction, isGooglePending] = useActionState(
    loginWithGoogleAction,
    initialGoogleState
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const fieldErrors = {
    email: clientErrors.email ?? loginState.fieldErrors?.email,
    password: clientErrors.password ?? loginState.fieldErrors?.password,
  };

  const bannerError =
    loginState.error ??
    googleState.error ??
    (urlError ? AUTH_ERROR_MESSAGES[urlError] ?? "Authentication failed. Please try again." : "");

  const handleClientSubmit = (e: FormEvent<HTMLFormElement>) => {
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    const nextErrors: { email?: string; password?: string } = {};
    if (!email) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_PATTERN.test(email)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      e.preventDefault();
      setClientErrors(nextErrors);
      return;
    }

    setClientErrors({});
  };

  return (
    <main className="grid min-h-screen bg-white lg:h-screen lg:grid-cols-2 lg:overflow-hidden">
      {/* LEFT: HORIZONTAL IMAGE SLIDER */}
      <section className="relative hidden h-screen overflow-hidden bg-zinc-950 text-white lg:block">
        <div
          className="absolute inset-0 flex transition-transform duration-1000 ease-in-out"
          style={{
            transform: `translateX(-${activeSlide * 100}%)`,
          }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.eyebrow}
              className="relative h-full min-w-full bg-cover bg-center"
              style={{
                backgroundImage: `url("${slide.image}")`,
              }}
            >
              <div className="absolute inset-0 bg-black/55" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />

              <div className="relative z-10 flex h-full min-h-full flex-col justify-between p-10 lg:p-12">
                <Link
                  href="/"
                  className="w-fit text-3xl font-black tracking-[5px]"
                >
                  NOVA<span className="text-amber-400">.</span>
                </Link>

                <div className="max-w-xl pb-12">
                  <p className="mb-5 text-xs font-bold uppercase tracking-[4px] text-amber-400">
                    {slide.eyebrow}
                  </p>

                  <h1 className="max-w-lg text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
                    {slide.title}
                  </h1>

                  <p className="mt-6 max-w-md text-sm leading-7 text-zinc-200 sm:text-base">
                    {slide.description}
                  </p>

                  <p className="mt-8 text-xs font-semibold tracking-[2px] text-white/70">
                    0{index + 1} / 0{slides.length}
                  </p>
                </div>

                <p className="text-xs text-white/60">
                  © 2026 NOVA Store. All rights reserved.
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="absolute bottom-12 left-12 z-20 flex items-center gap-2 lg:left-14">
          {slides.map((slide, index) => (
            <button
              key={slide.eyebrow}
              type="button"
              onClick={() => setActiveSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                activeSlide === index
                  ? "w-12 bg-amber-400"
                  : "w-5 bg-white/40 hover:bg-white"
              }`}
            />
          ))}
        </div>
      </section>

      {/* RIGHT: LOGIN FORM */}
      <section className="flex items-center justify-center overflow-y-auto px-6 py-8 sm:px-12 lg:px-10">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-6 inline-block text-2xl font-black tracking-[4px] text-[#18181B] lg:hidden"
          >
            NOVA<span className="text-[#FBBF24]">.</span>
          </Link>

          <div>
            <p className="text-xs font-bold uppercase tracking-[3px] text-amber-600">
              Your Account
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#18181B] sm:text-4xl">
              Welcome back.
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#71717A]">
              Enter your details to access your NOVA account.
            </p>
          </div>

          {registered && !bannerError && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-[#FBBF24] bg-amber-50 px-4 py-3 text-sm font-medium text-[#18181B]"
            >
              Account created successfully. Please sign in to continue.
            </div>
          )}

          {bannerError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {bannerError}
            </div>
          )}

          <form
            action={loginFormAction}
            onSubmit={handleClientSubmit}
            noValidate
            className="mt-6 space-y-5"
          >
            <input type="hidden" name="callbackUrl" value={callbackUrl} />

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-[#18181B]"
              >
                Email Address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
                onChange={() =>
                  setClientErrors((prev) => ({ ...prev, email: undefined }))
                }
                aria-invalid={Boolean(fieldErrors.email)}
                className={`h-11 w-full rounded-xl border bg-[#F8F8F8] px-4 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:bg-white ${
                  fieldErrors.email
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#E4E4E7] focus:border-[#FBBF24]"
                }`}
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-sm font-semibold text-[#18181B]"
                >
                  Password
                </label>

                <Link
                  href="/contact"
                  className="text-xs font-semibold text-[#71717A] hover:text-[#18181B]"
                >
                  Need help signing in?
                </Link>
              </div>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  onChange={() =>
                    setClientErrors((prev) => ({ ...prev, password: undefined }))
                  }
                  aria-invalid={Boolean(fieldErrors.password)}
                  className={`h-11 w-full rounded-xl border bg-[#F8F8F8] px-4 pr-20 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] focus:bg-white ${
                    fieldErrors.password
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

              {fieldErrors.password && (
                <p className="mt-1.5 text-xs font-medium text-red-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoginPending || isGooglePending}
              className="h-11 w-full rounded-xl bg-[#FBBF24] text-sm font-bold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoginPending ? "Signing in..." : "Sign In →"}
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-4">
            <div className="h-px flex-1 bg-[#E4E4E7]" />
            <span className="text-xs text-[#71717A]">OR CONTINUE WITH</span>
            <div className="h-px flex-1 bg-[#E4E4E7]" />
          </div>

          {/* Google Button */}
          <form action={googleFormAction}>
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <button
              type="submit"
              disabled={isLoginPending || isGooglePending}
              className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-[#E4E4E7] bg-white text-sm font-semibold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              {isGooglePending ? "Connecting to Google..." : "Continue with Google"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#71717A]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-bold text-[#18181B] underline decoration-[#FBBF24] decoration-2 underline-offset-4"
            >
              Create account
            </Link>
          </p>

          <Link
            href="/"
            className="mt-6 block text-center text-xs font-medium text-[#71717A] transition hover:text-[#18181B]"
          >
            ← Back to NOVA Store
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-white text-sm text-[#71717A]">
          Loading sign-in page...
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
