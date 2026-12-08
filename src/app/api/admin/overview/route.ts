import { NextRequest, NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import { getAdminRevenueReport } from "@/lib/orders-service";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";

export async function GET(request: NextRequest) {
  try {
    const result = await requireApiAdmin();
    if (result.response) {
      return result.response;
    }

    await connectDB();

    const range = request.nextUrl.searchParams.get("range");
    const [totalProducts, totalUsers, totalOrders, revenue] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments(),
      Order.countDocuments(),
      getAdminRevenueReport(range),
    ]);

    return NextResponse.json({
      admin: {
        id: result.user.id,
        email: result.user.email,
        role: result.user.role,
      },
      counts: {
        totalProducts,
        totalUsers,
        totalOrders,
      },
      revenue,
    });
  } catch (error) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}
