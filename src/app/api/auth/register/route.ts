import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { sendWelcomeEmail } from "@/lib/email-service";
import { connectDB } from "@/lib/mongodb";
import {
  checkRateLimit,
  getClientIpFromHeaders,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";
import { registerApiSchema, zodFieldErrors } from "@/lib/validation";
import User from "@/models/User";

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

    const parsed = registerApiSchema.safeParse({
      name: typeof body.name === "string" ? body.name : "",
      email: typeof body.email === "string" ? body.email : "",
      password: typeof body.password === "string" ? body.password : "",
      confirmPassword:
        typeof body.confirmPassword === "string"
          ? body.confirmPassword
          : undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: zodFieldErrors(parsed.error),
        },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;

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
    if (
      error &&
      typeof error === "object" &&
      (error as { code?: number }).code === 11000
    ) {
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

    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
