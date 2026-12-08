import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/auth-helpers";
import { connectDB } from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";

export async function GET() {
  const result = await requireApiAdmin();
  if (result.response) {
    return result.response;
  }

  await connectDB();

  const [totalProducts, totalUsers, totalOrders] = await Promise.all([
    Product.countDocuments(),
    User.countDocuments(),
    Order.countDocuments(),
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
  });
}
