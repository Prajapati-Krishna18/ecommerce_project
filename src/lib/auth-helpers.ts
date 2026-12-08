import mongoose from "mongoose";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { connectDB } from "@/lib/mongodb";
import User, { type UserRole } from "@/models/User";

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  image?: string;
  role: UserRole;
  isActive: boolean;
};

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.AUTH_GOOGLE_ID?.trim() &&
      process.env.AUTH_GOOGLE_SECRET?.trim()
  );
}

export async function getSession() {
  try {
    return await auth();
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const session = await getSession();
    const userId = session?.user?.id;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return null;
    }

    await connectDB();

    const dbUser = await User.findById(userId)
      .select("name email image role isActive")
      .lean();

    if (!dbUser || !dbUser.isActive) {
      return null;
    }

    return {
      id: dbUser._id.toString(),
      name: dbUser.name,
      email: dbUser.email,
      image: dbUser.image,
      role: dbUser.role,
      isActive: dbUser.isActive,
    };
  } catch (error) {
    console.error("getCurrentUser error:", error);
    return null;
  }
}

export async function requireUser(callbackUrl?: string): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();

  if (!user) {
    const loginUrl = callbackUrl
      ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
      : "/login";
    redirect(loginUrl);
  }

  return user;
}

export async function requireAdmin(callbackUrl = "/admin"): Promise<AuthenticatedUser> {
  const user = await requireUser(callbackUrl);

  if (user.role !== "ADMIN") {
    redirect("/?error=forbidden");
  }

  return user;
}

export async function requireApiUser(): Promise<
  | { user: AuthenticatedUser; response?: never }
  | { user?: never; response: NextResponse }
> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  return { user };
}

export async function requireApiAdmin(): Promise<
  | { user: AuthenticatedUser; response?: never }
  | { user?: never; response: NextResponse }
> {
  const result = await requireApiUser();
  if (result.response) {
    return result;
  }

  if (result.user.role !== "ADMIN") {
    return {
      response: NextResponse.json(
        { error: "Forbidden. Admin role required." },
        { status: 403 }
      ),
    };
  }

  return { user: result.user };
}
