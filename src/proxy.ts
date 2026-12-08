import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

const { auth } = NextAuth(authConfig);

const GUEST_ONLY_PREFIXES = ["/login", "/register"];
const USER_ONLY_PREFIXES = [
  "/checkout",
  "/orders",
  "/wishlist",
  "/account",
  "/notifications",
];
const ADMIN_ONLY_PREFIXES = ["/admin"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;
  const isAuthenticated = Boolean(user?.id);

  // Guest-only routes: redirect authenticated users away
  if (matchesPrefix(pathname, GUEST_ONLY_PREFIXES)) {
    if (isAuthenticated) {
      const target = user?.role === "ADMIN" ? "/admin" : "/account";
      return NextResponse.redirect(new URL(target, req.url));
    }
    return NextResponse.next();
  }

  // Admin-only routes: require authentication AND ADMIN role
  if (matchesPrefix(pathname, ADMIN_ONLY_PREFIXES)) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    if (user?.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/?error=forbidden", req.url));
    }

    return NextResponse.next();
  }

  // User-only routes: require authentication
  if (matchesPrefix(pathname, USER_ONLY_PREFIXES)) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/login",
    "/register",
    "/checkout/:path*",
    "/orders/:path*",
    "/wishlist/:path*",
    "/account/:path*",
    "/notifications/:path*",
    "/admin/:path*",
  ],
};
