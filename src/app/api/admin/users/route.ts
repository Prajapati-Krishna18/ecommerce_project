import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import User from "@/models/User";

export type AdminUserDTO = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "USER" | "ADMIN";
  provider: "credentials" | "google";
  isActive: boolean;
  orderCount: number;
  createdAt: string;
};

export async function queryAdminUsers(options?: {
  search?: string;
  role?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{
  users: AdminUserDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalUsers: number;
    activeUsers: number;
    adminCount: number;
  };
}> {
  await connectDB();

  const filter: Record<string, unknown> = {};
  const role = options?.role?.trim().toUpperCase();
  if (role === "USER" || role === "ADMIN") {
    filter.role = role;
  }

  const status = options?.status?.trim().toUpperCase();
  if (status === "ACTIVE") {
    filter.isActive = true;
  } else if (status === "INACTIVE") {
    filter.isActive = false;
  }

  const search = options?.search?.trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const limit = Math.min(50, Math.max(1, Math.floor(options?.limit ?? 15)));
  const requestedPage = Math.max(1, Math.floor(options?.page ?? 1));

  const [totalCount, allMeta] = await Promise.all([
    User.countDocuments(filter),
    User.find({}).select("role isActive").lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const currentPage = Math.min(requestedPage, totalPages);

  const docs = await User.find(filter)
    .select("name email phone role provider isActive createdAt")
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * limit)
    .limit(limit)
    .lean();

  const userIds = docs.map((d) => d._id);
  const orderCountsAgg =
    userIds.length > 0
      ? await Order.aggregate<{ _id: unknown; count: number }>([
          { $match: { user: { $in: userIds } } },
          { $group: { _id: "$user", count: { $sum: 1 } } },
        ])
      : [];

  const orderCountMap = new Map<string, number>();
  for (const row of orderCountsAgg) {
    orderCountMap.set(String(row._id), row.count);
  }

  let activeUsers = 0;
  let adminCount = 0;
  for (const u of allMeta) {
    if (u.isActive) activeUsers += 1;
    if (u.role === "ADMIN") adminCount += 1;
  }

  return {
    users: docs.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      phone: u.phone ?? "",
      role: u.role,
      provider: u.provider,
      isActive: Boolean(u.isActive),
      orderCount: orderCountMap.get(u._id.toString()) ?? 0,
      createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : "",
    })),
    totalCount,
    currentPage,
    totalPages,
    stats: {
      totalUsers: allMeta.length,
      activeUsers,
      adminCount,
    },
  };
}

export async function GET(request: Request) {
  try {
    const authResult = await requireApiAdmin();
    if (authResult.response) {
      return authResult.response;
    }

    const { searchParams } = new URL(request.url);
    const result = await queryAdminUsers({
      search: searchParams.get("search") ?? undefined,
      role: searchParams.get("role") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      page: Number(searchParams.get("page") ?? 1) || 1,
      limit: Number(searchParams.get("limit") ?? 15) || 15,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Unable to load users." },
      { status: 500 }
    );
  }
}
