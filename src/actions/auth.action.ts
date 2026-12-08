"use server";

import { headers } from "next/headers";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { isGoogleAuthConfigured } from "@/lib/auth-helpers";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";

export type LoginActionState = {
  error?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
};

export type GoogleLoginState = {
  error?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeRedirectPath(rawPath: unknown, fallback = "/account"): string {
  if (typeof rawPath !== "string") return fallback;
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

export async function loginWithCredentialsAction(
  _prevState: LoginActionState,
  formData: FormData
): Promise<LoginActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const redirectTo = sanitizeRedirectPath(formData.get("callbackUrl"), "/account");

  const reqHeaders = await headers();
  const clientIp = getClientIpFromHeaders(reqHeaders);
  const rate = checkRateLimit({
    key: `login:${clientIp}:${email || "anon"}`,
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });

  if (!rate.allowed) {
    return {
      error: `Too many sign-in attempts. Please try again in ${rate.retryAfterSeconds} seconds.`,
    };
  }

  const fieldErrors: NonNullable<LoginActionState["fieldErrors"]> = {};

  if (!email) {
    fieldErrors.email = "Email address is required.";
  } else if (!EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (!password) {
    fieldErrors.password = "Password is required.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo,
    });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      const errorCode =
        "code" in error && typeof error.code === "string" ? error.code : "";

      if (errorCode === "account_inactive") {
        return {
          error:
            "Your account is currently inactive. Please contact customer support.",
        };
      }

      if (
        error.type === "CredentialsSignin" ||
        error.type === "CallbackRouteError"
      ) {
        return {
          error: "Invalid email address or password.",
        };
      }

      return {
        error: "Unable to sign in right now. Please try again.",
      };
    }

    throw error;
  }
}

export async function loginWithGoogleAction(
  _prevState: GoogleLoginState,
  formData: FormData
): Promise<GoogleLoginState> {
  if (!isGoogleAuthConfigured()) {
    return {
      error:
        "Google sign-in is not configured yet. Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET in .env.local.",
    };
  }

  const redirectTo = sanitizeRedirectPath(formData.get("callbackUrl"), "/account");

  try {
    await signIn("google", { redirectTo });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: "Google sign-in failed. Please try again.",
      };
    }
    throw error;
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
