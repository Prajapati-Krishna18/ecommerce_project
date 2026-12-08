import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { authConfig } from "@/auth.config";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

class AccountInactiveError extends CredentialsSignin {
  code = "account_inactive";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password || !EMAIL_PATTERN.test(email)) {
          return null;
        }

        await connectDB();

        const user = await User.findOne({ email }).select("+password");
        if (!user) {
          return null;
        }

        if (!user.isActive) {
          throw new AccountInactiveError();
        }

        if (!user.password) {
          return null;
        }

        const passwordMatches = await bcrypt.compare(password, user.password);
        if (!passwordMatches) {
          return null;
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image ?? null,
          role: user.role,
        };
      },
    }),
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const email = user.email?.trim().toLowerCase();
        if (!email) {
          return "/login?error=OAuthEmailMissing";
        }

        if (profile && profile.email_verified === false) {
          return "/login?error=EmailNotVerified";
        }

        await connectDB();

        let existingUser = await User.findOne({ email });

        if (existingUser) {
          if (!existingUser.isActive) {
            return "/login?error=AccountInactive";
          }

          if (!existingUser.image && user.image) {
            existingUser.image = user.image;
            await existingUser.save();
          }
        } else {
          existingUser = await User.create({
            name: user.name?.trim() || "NOVA Customer",
            email,
            image: user.image ?? undefined,
            role: "USER",
            provider: "google",
            isActive: true,
          });
        }

        user.id = existingUser._id.toString();
        user.role = existingUser.role;
        user.name = existingUser.name;
        user.email = existingUser.email;
        user.image = existingUser.image ?? null;
      }

      return true;
    },
  },
});
