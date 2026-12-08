import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/email-service";
import { connectDB } from "@/lib/mongodb";
import {
  checkRateLimit,
  getClientIpFromHeaders,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
import User from "@/models/User";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_POLICY = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export async function POST(request: Request) {
  try {
    const clientIp = getClientIpFromHeaders(request.headers);
    const rate = checkRateLimit({
      key: `register:${clientIp}`,
      limit: 20,
      windowMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return rateLimitExceededResponse(
        rate.retryAfterSeconds,
        "Too many registration attempts. Please try again later."
      );
    }

    const body = (await request.json().catch(() => null)) as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      confirmPassword?: unknown;
    } | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const confirmPassword =
      typeof body.confirmPassword === "string" ? body.confirmPassword : undefined;

    const fieldErrors: Record<string, string> = {};

    if (!name) {
      fieldErrors.name = "Full name is required.";
    } else if (name.length < 2 || name.length > 80) {
      fieldErrors.name = "Full name must be between 2 and 80 characters.";
    }

    if (!email) {
      fieldErrors.email = "Email address is required.";
    } else if (!EMAIL_PATTERN.test(email)) {
      fieldErrors.email = "Please enter a valid email address.";
    }

    if (!password) {
      fieldErrors.password = "Password is required.";
    } else if (!PASSWORD_POLICY.test(password)) {
      fieldErrors.password =
        "Password must be at least 8 characters and include at least one letter and one number.";
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      fieldErrors.confirmPassword = "Passwords do not match.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectDB();

    const existingUser = await User.findOne({ email }).select("_id").lean();
    if (existingUser) {
      return NextResponse.json(
        {
          error: "An account with this email already exists.",
          fieldErrors: {
            email: "An account with this email already exists.",
          },
        },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const createdUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "USER",
      provider: "credentials",
      isActive: true,
    });

    await sendWelcomeEmail({
      to: createdUser.email,
      name: createdUser.name,
    }).catch(() => undefined);

    return NextResponse.json(
      {
        message: "Account created successfully.",
        user: {
          id: createdUser._id.toString(),
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
