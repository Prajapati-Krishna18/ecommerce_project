import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/models/User";

const isHttpsDeployment =
  process.env.VERCEL === "1" ||
  Boolean(process.env.AUTH_URL?.trim().startsWith("https://")) ||
  Boolean(process.env.NEXTAUTH_URL?.trim().startsWith("https://"));

export const authConfig: NextAuthConfig = {
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  useSecureCookies: isHttpsDeployment,
  cookies: {
    sessionToken: {
      name: isHttpsDeployment
        ? "__Secure-authjs.session-token"
        : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isHttpsDeployment,
      },
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  trustHost: true,
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.name = user.name;
        token.email = user.email;
        token.picture = user.image;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.id && token.role) {
        session.user.id = String(token.id);
        session.user.role = token.role as UserRole;
        if (token.name) session.user.name = token.name;
        if (token.email) session.user.email = token.email;
        if (typeof token.picture === "string") {
          session.user.image = token.picture;
        }
      }
      return session;
    },
  },
};
