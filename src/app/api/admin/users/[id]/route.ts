import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import User, { USER_ROLES, type UserRole } from "@/models/User";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    if (id === authResult.user.id) {
      return NextResponse.json(
        {
          error:
            "You cannot modify the role or active status of your own signed-in administrator account.",
        },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {};
    if ("role" in body) {
      const nextRole =
        typeof body.role === "string" ? body.role.trim().toUpperCase() : "";
      if (!USER_ROLES.includes(nextRole as UserRole)) {
        return NextResponse.json(
          { error: "Role must be USER or ADMIN." },
          { status: 400 }
        );
      }
      updates.role = nextRole;
    }

    if ("isActive" in body) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { error: "isActive must be a boolean." },
          { status: 400 }
        );
      }
      updates.isActive = body.isActive;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid user fields provided." },
        { status: 400 }
      );
    }

    await connectDB();

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    )
      .select("name email phone role provider isActive createdAt")
      .lean();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    revalidatePath("/admin");
    revalidatePath("/admin/users");

    return NextResponse.json(
      {
        user: {
          id: updated._id.toString(),
          name: updated.name,
          email: updated.email,
          phone: updated.phone ?? "",
          role: updated.role,
          provider: updated.provider,
          isActive: Boolean(updated.isActive),
          createdAt: updated.createdAt
            ? new Date(updated.createdAt).toISOString()
            : "",
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update user." },
      { status: 500 }
    );
  }
}
