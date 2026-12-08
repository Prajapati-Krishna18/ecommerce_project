import crypto from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { notifyOrderEvent } from "@/lib/notifications-service";
import {
  canAdminTransitionOrder,
  canUserCancelOrder,
  canUserRequestReturn,
  isWithinReturnWindow,
  ORDER_STATUSES,
  RETURN_WINDOW_DAYS,
  USER_RETURNABLE_STATUSES,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
} from "@/lib/order-status";
import { calculateCartTotals } from "@/lib/pricing";
import Cart from "@/models/Cart";
import Order, {
  type IOrder,
  type IOrderItem,
  type IShippingAddress,
  type OrderStatusActor,
} from "@/models/Order";
import Product from "@/models/Product";
import RevenueEntry from "@/models/RevenueEntry";
import User, { type IAddress } from "@/models/User";

export class OrderServiceError extends Error {
  statusCode: number;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    statusCode = 400,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "OrderServiceError";
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

export type OrderItemDTO = {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  price: number;
  quantity: number;
  itemSubtotal: number;
  variant: string;
};

export type OrderStatusHistoryDTO = {
  status: OrderStatus;
  note: string;
  actor: OrderStatusActor;
  changedAt: string;
};

export type OrderDTO = {
  id: string;
  orderNumber: string;
  customerEmail: string;
  items: OrderItemDTO[];
  shippingAddress: IShippingAddress;
  deliveryInstructions: string;
  subtotal: number;
  shippingCharge: number;
  total: number;
  totalQuantity: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusReason: string;
  deliveredAt: string | null;
  statusHistory: OrderStatusHistoryDTO[];
  createdAt: string;
  updatedAt: string;
};

export type ShippingInput = {
  fullName: string;
  customerEmail?: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  deliveryInstructions?: string;
};

export type SavedAddressDTO = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateShippingFields(
  input: Partial<ShippingInput>,
  options?: { requireEmail?: boolean }
): {
  valid: boolean;
  sanitized: Required<ShippingInput>;
  fieldErrors: Record<string, string>;
} {
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  const customerEmail =
    typeof input.customerEmail === "string"
      ? input.customerEmail.trim().toLowerCase()
      : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const street = typeof input.street === "string" ? input.street.trim() : "";
  const city = typeof input.city === "string" ? input.city.trim() : "";
  const state = typeof input.state === "string" ? input.state.trim() : "";
  const postalCode =
    typeof input.postalCode === "string" ? input.postalCode.trim() : "";
  const country =
    typeof input.country === "string" && input.country.trim()
      ? input.country.trim()
      : "India";
  const deliveryInstructions =
    typeof input.deliveryInstructions === "string"
      ? input.deliveryInstructions.trim().slice(0, 300)
      : "";

  const fieldErrors: Record<string, string> = {};

  if (!fullName || fullName.length < 2) {
    fieldErrors.fullName = "Full name must be at least 2 characters.";
  } else if (fullName.length > 100) {
    fieldErrors.fullName = "Full name cannot exceed 100 characters.";
  }

  if (options?.requireEmail) {
    if (!customerEmail || !EMAIL_PATTERN.test(customerEmail)) {
      fieldErrors.customerEmail = "Please enter a valid email address.";
    }
  } else if (customerEmail && !EMAIL_PATTERN.test(customerEmail)) {
    fieldErrors.customerEmail = "Please enter a valid email address.";
  }

  const digitsOnly = phone.replace(/\D/g, "");
  if (
    !phone ||
    !/^\+?[0-9\s\-()]{10,18}$/.test(phone) ||
    digitsOnly.length < 10 ||
    digitsOnly.length > 15
  ) {
    fieldErrors.phone =
      "Please enter a valid phone number (10 to 15 digits).";
  }

  if (!street || street.length < 5) {
    fieldErrors.street =
      "Delivery street address must be at least 5 characters.";
  } else if (street.length > 220) {
    fieldErrors.street = "Delivery street address is too long.";
  }

  if (!city || city.length < 2) {
    fieldErrors.city = "City is required.";
  }

  if (!state || state.length < 2) {
    fieldErrors.state = "State is required.";
  }

  const isIndia = country.toLowerCase() === "india";
  if (isIndia) {
    if (!/^\d{6}$/.test(postalCode)) {
      fieldErrors.postalCode = "Please enter a valid 6-digit PIN code.";
    }
  } else if (!/^[A-Za-z0-9\-\s]{4,10}$/.test(postalCode)) {
    fieldErrors.postalCode = "Please enter a valid postal code.";
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    sanitized: {
      fullName,
      customerEmail,
      phone,
      street,
      city,
      state,
      postalCode,
      country,
      deliveryInstructions,
    },
    fieldErrors,
  };
}

function generateOrderNumber(): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `NOVA-${year}-${suffix}`;
}

export function serializeOrder(
  doc: IOrder & { _id: mongoose.Types.ObjectId }
): OrderDTO {
  const items: OrderItemDTO[] = (doc.items ?? []).map(
    (item: IOrderItem & { _id?: mongoose.Types.ObjectId }, index) => {
      const variantParts = [
        item.selectedVariant?.color,
        item.selectedVariant?.size,
      ]
        .map((part) => part?.trim())
        .filter(Boolean);

      return {
        id: item._id?.toString() ?? `${item.product.toString()}-${index}`,
        productId: item.product.toString(),
        productName: item.productName,
        productImage: item.productImage,
        price: item.price,
        quantity: item.quantity,
        itemSubtotal: item.price * item.quantity,
        variant: variantParts.join(" / ") || "Standard",
      };
    }
  );

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const id = doc._id.toString();
  const createdIso = new Date(doc.createdAt).toISOString();
  const updatedIso = new Date(doc.updatedAt).toISOString();
  const rawHistory = Array.isArray(doc.statusHistory) ? doc.statusHistory : [];
  const statusHistory: OrderStatusHistoryDTO[] =
    rawHistory.length > 0
      ? [...rawHistory]
          .sort(
            (a, b) =>
              new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime()
          )
          .map((entry) => ({
            status: entry.status,
            note: entry.note ?? "",
            actor: entry.actor ?? "SYSTEM",
            changedAt: new Date(entry.changedAt).toISOString(),
          }))
      : [
          {
            status: doc.orderStatus,
            note: doc.statusReason ?? "",
            actor: "SYSTEM",
            changedAt: updatedIso,
          },
        ];

  return {
    id,
    orderNumber:
      doc.orderNumber?.trim() || `NOVA-${id.slice(-8).toUpperCase()}`,
    customerEmail: doc.customerEmail ?? "",
    items,
    shippingAddress: {
      fullName: doc.shippingAddress.fullName,
      phone: doc.shippingAddress.phone,
      street: doc.shippingAddress.street,
      city: doc.shippingAddress.city,
      state: doc.shippingAddress.state,
      postalCode: doc.shippingAddress.postalCode,
      country: doc.shippingAddress.country || "India",
    },
    deliveryInstructions: doc.deliveryInstructions ?? "",
    subtotal: doc.subtotal,
    shippingCharge: doc.shippingCharge,
    total: doc.total,
    totalQuantity,
    paymentMethod: doc.paymentMethod,
    paymentStatus: doc.paymentStatus,
    orderStatus: doc.orderStatus,
    statusReason: doc.statusReason ?? "",
    deliveredAt: doc.deliveredAt ? new Date(doc.deliveredAt).toISOString() : null,
    statusHistory,
    createdAt: createdIso,
    updatedAt: updatedIso,
  };
}

function isUnsupportedTransactionError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; codeName?: string; message?: string };
  if (err.code === 20 || err.codeName === "IllegalOperation") {
    return true;
  }
  const msg = err.message ?? "";
  return (
    /Transaction numbers are only allowed on a replica set/i.test(msg) ||
    /does not support transactions/i.test(msg)
  );
}

function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  return (error as { code?: number }).code === 11000;
}

export async function createCodOrderForUser(
  userId: string,
  params: {
    shippingAddress: Partial<ShippingInput>;
    paymentMethod?: unknown;
    idempotencyKey?: unknown;
    saveAddress?: boolean;
  }
): Promise<{
  order: OrderDTO;
  duplicate: boolean;
  transactionMode: "transaction" | "compensating-atomic";
}> {
  if (
    params.paymentMethod !== undefined &&
    params.paymentMethod !== "COD"
  ) {
    throw new OrderServiceError(
      "Only Cash on Delivery (COD) is currently supported.",
      400
    );
  }

  await connectDB();

  const dbUser = await User.findById(userId).select("name email isActive").lean();
  if (!dbUser || !dbUser.isActive) {
    throw new OrderServiceError("Authenticated user account not found.", 401);
  }

  const addressCheck = validateShippingFields(
    {
      ...params.shippingAddress,
      customerEmail:
        params.shippingAddress.customerEmail?.trim() || dbUser.email,
    },
    { requireEmail: true }
  );

  if (!addressCheck.valid) {
    const firstMessage =
      Object.values(addressCheck.fieldErrors)[0] ??
      "Please check your delivery details.";
    throw new OrderServiceError(firstMessage, 400, addressCheck.fieldErrors);
  }

  const rawKey =
    typeof params.idempotencyKey === "string"
      ? params.idempotencyKey.trim()
      : "";
  const idempotencyKey =
    rawKey.length > 0 && rawKey.length <= 120 ? rawKey : undefined;

  if (idempotencyKey) {
    const existingOrder = await Order.findOne({
      user: userId,
      idempotencyKey,
    }).lean();
    if (existingOrder) {
      return {
        order: serializeOrder(existingOrder),
        duplicate: true,
        transactionMode: "transaction",
      };
    }
  }

  const cartDoc = await Cart.findOne({ user: userId }).lean();
  if (!cartDoc || cartDoc.products.length === 0) {
    throw new OrderServiceError(
      "Your shopping cart is empty. Add items before placing an order.",
      400
    );
  }

  const productIds = Array.from(
    new Set(cartDoc.products.map((entry) => entry.product.toString()))
  ).map((id) => new mongoose.Types.ObjectId(id));

  const dbProducts = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  }).lean();

  const productMap = new Map(
    dbProducts.map((product) => [product._id.toString(), product])
  );

  // Aggregate total requested quantity per product across variants
  const requiredByProduct = new Map<string, number>();
  const orderItems: IOrderItem[] = [];

  for (const cartEntry of cartDoc.products) {
    const productId = cartEntry.product.toString();
    const dbProduct = productMap.get(productId);

    if (!dbProduct || !dbProduct.isActive) {
      throw new OrderServiceError(
        "One or more items in your cart are no longer available.",
        409
      );
    }

    const quantity = Math.floor(Number(cartEntry.quantity));
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new OrderServiceError(
        `Invalid quantity for ${dbProduct.name}.`,
        400
      );
    }

    const totalForProduct = (requiredByProduct.get(productId) ?? 0) + quantity;
    if (totalForProduct > dbProduct.stock) {
      throw new OrderServiceError(
        dbProduct.stock === 0
          ? `${dbProduct.name} is currently out of stock.`
          : `Only ${dbProduct.stock} unit(s) of ${dbProduct.name} available in stock.`,
        409
      );
    }

    requiredByProduct.set(productId, totalForProduct);

    orderItems.push({
      product: dbProduct._id,
      productName: dbProduct.name,
      productImage: dbProduct.images[0] ?? "",
      price: dbProduct.price,
      quantity,
      selectedVariant: cartEntry.selectedVariant
        ? {
            color: cartEntry.selectedVariant.color,
            size: cartEntry.selectedVariant.size,
          }
        : undefined,
    });
  }

  const totals = calculateCartTotals(
    orderItems.map((item) => ({ price: item.price, quantity: item.quantity }))
  );

  const sanitized = addressCheck.sanitized;
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const now = new Date();
  const orderPayload = {
    user: userObjectId,
    orderNumber: generateOrderNumber(),
    customerEmail: sanitized.customerEmail,
    items: orderItems,
    shippingAddress: {
      fullName: sanitized.fullName,
      phone: sanitized.phone,
      street: sanitized.street,
      city: sanitized.city,
      state: sanitized.state,
      postalCode: sanitized.postalCode,
      country: sanitized.country,
    },
    deliveryInstructions: sanitized.deliveryInstructions || undefined,
    subtotal: totals.subtotal,
    shippingCharge: totals.shipping,
    total: totals.total,
    paymentMethod: "COD" as const,
    paymentStatus: "PENDING" as const,
    orderStatus: "PENDING" as const,
    idempotencyKey,
    statusHistory: [
      {
        status: "PENDING" as const,
        note: "COD order placed by customer",
        actor: "CUSTOMER" as const,
        updatedBy: userObjectId,
        changedAt: now,
      },
    ],
  };

  let createdDoc: (IOrder & { _id: mongoose.Types.ObjectId }) | null = null;
  let transactionMode: "transaction" | "compensating-atomic" = "transaction";

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      if (idempotencyKey) {
        const dup = await Order.findOne({
          user: userId,
          idempotencyKey,
        })
          .session(session)
          .lean();
        if (dup) {
          createdDoc = dup;
          return;
        }
      }

      for (const [productId, qtyToDeduct] of requiredByProduct.entries()) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            isActive: true,
            stock: { $gte: qtyToDeduct },
          },
          { $inc: { stock: -qtyToDeduct } },
          { session, new: true }
        ).lean();

        if (!updatedProduct) {
          const current = await Product.findById(productId)
            .select("name stock")
            .session(session)
            .lean();
          throw new OrderServiceError(
            current
              ? `Insufficient stock for ${current.name} (${current.stock} available).`
              : "Product is no longer available.",
            409
          );
        }
      }

      const [orderDoc] = await Order.create([orderPayload], { session });
      createdDoc = orderDoc.toObject() as IOrder & {
        _id: mongoose.Types.ObjectId;
      };

      await Cart.findOneAndUpdate(
        { user: userId },
        { $set: { products: [] } },
        { session }
      );
    });
  } catch (error) {
    if (isDuplicateKeyError(error) && idempotencyKey) {
      const existingOrder = await Order.findOne({
        user: userId,
        idempotencyKey,
      }).lean();
      if (existingOrder) {
        return {
          order: serializeOrder(existingOrder),
          duplicate: true,
          transactionMode: "transaction",
        };
      }
    }

    if (!isUnsupportedTransactionError(error)) {
      throw error;
    }

    // Fallback when standalone MongoDB without replica set is used
    transactionMode = "compensating-atomic";
    const decremented: Array<{ productId: string; quantity: number }> = [];

    try {
      for (const [productId, qtyToDeduct] of requiredByProduct.entries()) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: productId,
            isActive: true,
            stock: { $gte: qtyToDeduct },
          },
          { $inc: { stock: -qtyToDeduct } },
          { new: true }
        ).lean();

        if (!updatedProduct) {
          throw new OrderServiceError(
            "Insufficient stock while confirming your order. Please refresh your cart.",
            409
          );
        }
        decremented.push({ productId, quantity: qtyToDeduct });
      }

      const orderDoc = await Order.create(orderPayload);
      createdDoc = orderDoc.toObject() as IOrder & {
        _id: mongoose.Types.ObjectId;
      };
    } catch (fallbackError) {
      for (const entry of decremented) {
        await Product.findByIdAndUpdate(entry.productId, {
          $inc: { stock: entry.quantity },
        }).catch(() => undefined);
      }

      if (isDuplicateKeyError(fallbackError) && idempotencyKey) {
        const existingOrder = await Order.findOne({
          user: userId,
          idempotencyKey,
        }).lean();
        if (existingOrder) {
          return {
            order: serializeOrder(existingOrder),
            duplicate: true,
            transactionMode,
          };
        }
      }

      throw fallbackError;
    }

    // Clear DB cart outside the stock-compensation try/catch so a transient cart clear error
    // never rolls back stock after the Order has already been persisted.
    await Cart.findOneAndUpdate(
      { user: userId },
      { $set: { products: [] } }
    ).catch((cartErr) => {
      console.error("Failed to clear cart after fallback COD order:", cartErr);
    });
  } finally {
    await session.endSession();
  }

  if (!createdDoc) {
    throw new OrderServiceError("Failed to create order.", 500);
  }

  // Re-check if idempotency returned an existing order before clearing/saving
  const wasDuplicate =
    Boolean(idempotencyKey) &&
    createdDoc.orderNumber !== orderPayload.orderNumber;

  if (!wasDuplicate && params.saveAddress) {
    await saveUserAddress(userId, {
      label: "Checkout",
      fullName: sanitized.fullName,
      phone: sanitized.phone,
      street: sanitized.street,
      city: sanitized.city,
      state: sanitized.state,
      postalCode: sanitized.postalCode,
      country: sanitized.country,
      isDefault: false,
    }).catch(() => undefined);
  }

  const serialized = serializeOrder(createdDoc);

  if (!wasDuplicate) {
    await notifyOrderEvent({
      userId,
      customerEmail: sanitized.customerEmail,
      customerName: sanitized.fullName,
      order: serialized,
    }).catch(() => undefined);
  }

  return {
    order: serialized,
    duplicate: wasDuplicate,
    transactionMode,
  };
}

export async function getUserOrders(
  userId: string,
  options?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }
): Promise<{
  orders: OrderDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    activeOrders: number;
  };
}> {
  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const filter: Record<string, unknown> = { user: userObjectId };

  const status = options?.status?.trim().toUpperCase();
  if (status && status !== "ALL") {
    filter.orderStatus = status;
  }

  const search = options?.search?.trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const orClauses: Record<string, unknown>[] = [
      { orderNumber: regex },
      { "items.productName": regex },
    ];
    if (mongoose.isValidObjectId(search)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(search) });
    }
    filter.$or = orClauses;
  }

  const limit = Math.min(50, Math.max(1, Math.floor(options?.limit ?? 10)));
  const requestedPage = Math.max(1, Math.floor(options?.page ?? 1));

  const [totalCount, allUserOrders] = await Promise.all([
    Order.countDocuments(filter),
    Order.find({ user: userObjectId }).select("orderStatus").lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const currentPage = Math.min(requestedPage, totalPages);

  const docs = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * limit)
    .limit(limit)
    .lean();

  const totalOrders = allUserOrders.length;
  const pendingOrders = allUserOrders.filter(
    (o) => o.orderStatus === "PENDING"
  ).length;
  const deliveredOrders = allUserOrders.filter(
    (o) => o.orderStatus === "DELIVERED"
  ).length;
  const activeOrders = allUserOrders.filter((o) =>
    ["PENDING", "CONFIRMED", "SHIPPED", "RETURN_REQUESTED"].includes(
      o.orderStatus
    )
  ).length;

  return {
    orders: docs.map((doc) => serializeOrder(doc)),
    totalCount,
    currentPage,
    totalPages,
    stats: {
      totalOrders,
      pendingOrders,
      deliveredOrders,
      activeOrders,
    },
  };
}

export async function getUserOrderByIdOrNumber(
  userId: string,
  idOrNumber: string
): Promise<OrderDTO | null> {
  await connectDB();

  const trimmed = idOrNumber.trim();
  if (!trimmed) return null;

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const query: Record<string, unknown> = { user: userObjectId };

  if (mongoose.isValidObjectId(trimmed)) {
    query.$or = [
      { _id: new mongoose.Types.ObjectId(trimmed) },
      { orderNumber: trimmed.toUpperCase() },
    ];
  } else {
    query.orderNumber = trimmed.toUpperCase();
  }

  const doc = await Order.findOne(query).lean();
  if (!doc) return null;

  return serializeOrder(doc);
}

export async function transitionUserOrderStatus(
  userId: string,
  idOrNumber: string,
  action: "CANCEL" | "REQUEST_RETURN",
  reason?: string
): Promise<OrderDTO> {
  await connectDB();

  const trimmed = idOrNumber.trim();
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const query: Record<string, unknown> = { user: userObjectId };

  if (mongoose.isValidObjectId(trimmed)) {
    query.$or = [
      { _id: new mongoose.Types.ObjectId(trimmed) },
      { orderNumber: trimmed.toUpperCase() },
    ];
  } else {
    query.orderNumber = trimmed.toUpperCase();
  }

  const orderDoc = await Order.findOne(query);
  if (!orderDoc) {
    throw new OrderServiceError("Order not found.", 404);
  }

  const cleanReason =
    typeof reason === "string" ? reason.trim().slice(0, 300) : "";

  if (action === "CANCEL") {
    if (!canUserCancelOrder(orderDoc.orderStatus)) {
      throw new OrderServiceError(
        `Order in status ${orderDoc.orderStatus} cannot be cancelled.`,
        400
      );
    }

    const previousStatus = orderDoc.orderStatus;
    orderDoc.orderStatus = "CANCELLED";
    if (cleanReason) {
      orderDoc.statusReason = cleanReason;
    }
    orderDoc.statusHistory = [
      ...(orderDoc.statusHistory ?? []),
      {
        status: "CANCELLED",
        note: cleanReason || "Cancelled by customer",
        actor: "CUSTOMER",
        updatedBy: userObjectId,
        changedAt: new Date(),
      },
    ];
    await orderDoc.save();

    // Restore stock for cancelled pre-shipped items
    const restoreCounts = new Map<string, number>();
    for (const item of orderDoc.items) {
      const pid = item.product.toString();
      restoreCounts.set(pid, (restoreCounts.get(pid) ?? 0) + item.quantity);
    }
    await Promise.all(
      Array.from(restoreCounts.entries()).map(([productId, qty]) =>
        Product.findByIdAndUpdate(productId, { $inc: { stock: qty } }).catch(
          (err) => {
            console.error(
              `Failed to restore stock for product ${productId}:`,
              err
            );
          }
        )
      )
    );

    const serialized = serializeOrder(
      orderDoc.toObject() as IOrder & { _id: mongoose.Types.ObjectId }
    );

    await notifyOrderEvent({
      userId,
      customerEmail: serialized.customerEmail,
      customerName: serialized.shippingAddress.fullName,
      order: serialized,
      previousStatus,
    }).catch(() => undefined);

    return serialized;
  }

  if (action === "REQUEST_RETURN") {
    if (!USER_RETURNABLE_STATUSES.includes(orderDoc.orderStatus)) {
      throw new OrderServiceError(
        "Return can only be requested for delivered orders.",
        400
      );
    }

    if (
      !canUserRequestReturn(orderDoc.orderStatus, orderDoc.deliveredAt) ||
      !isWithinReturnWindow(orderDoc.deliveredAt)
    ) {
      throw new OrderServiceError(
        `Return window (${RETURN_WINDOW_DAYS} days from delivery) has expired for this order.`,
        400
      );
    }

    const previousStatus = orderDoc.orderStatus;
    orderDoc.orderStatus = "RETURN_REQUESTED";
    if (cleanReason) {
      orderDoc.statusReason = cleanReason;
    }
    orderDoc.statusHistory = [
      ...(orderDoc.statusHistory ?? []),
      {
        status: "RETURN_REQUESTED",
        note: cleanReason || "Return requested by customer",
        actor: "CUSTOMER",
        updatedBy: userObjectId,
        changedAt: new Date(),
      },
    ];
    await orderDoc.save();

    const serialized = serializeOrder(
      orderDoc.toObject() as IOrder & { _id: mongoose.Types.ObjectId }
    );

    await notifyOrderEvent({
      userId,
      customerEmail: serialized.customerEmail,
      customerName: serialized.shippingAddress.fullName,
      order: serialized,
      previousStatus,
    }).catch(() => undefined);

    return serialized;
  }

  throw new OrderServiceError("Unsupported order action.", 400);
}

export async function updateOrderStatusByAdmin(
  idOrNumber: string,
  nextStatusRaw: string,
  reason?: string,
  adminUserId?: string
): Promise<{
  order: OrderDTO;
  statusChanged: boolean;
}> {
  await connectDB();

  const nextStatus = nextStatusRaw.trim().toUpperCase() as OrderStatus;
  if (!ORDER_STATUSES.includes(nextStatus)) {
    throw new OrderServiceError("Invalid order status value.", 400);
  }

  const trimmed = idOrNumber.trim();
  const query: Record<string, unknown> = mongoose.isValidObjectId(trimmed)
    ? {
        $or: [
          { _id: new mongoose.Types.ObjectId(trimmed) },
          { orderNumber: trimmed.toUpperCase() },
        ],
      }
    : { orderNumber: trimmed.toUpperCase() };

  const orderDoc = await Order.findOne(query);
  if (!orderDoc) {
    throw new OrderServiceError("Order not found.", 404);
  }

  const previousStatus = orderDoc.orderStatus;
  if (previousStatus === nextStatus) {
    return {
      order: serializeOrder(
        orderDoc.toObject() as IOrder & { _id: mongoose.Types.ObjectId }
      ),
      statusChanged: false,
    };
  }

  if (!canAdminTransitionOrder(previousStatus, nextStatus)) {
    throw new OrderServiceError(
      `Cannot transition order from ${previousStatus} to ${nextStatus}.`,
      400
    );
  }

  const cleanReason =
    typeof reason === "string" && reason.trim()
      ? reason.trim().slice(0, 300)
      : "";

  orderDoc.orderStatus = nextStatus;
  if (nextStatus === "DELIVERED") {
    if (!orderDoc.deliveredAt) {
      orderDoc.deliveredAt = new Date();
    }
    if (orderDoc.paymentMethod === "COD") {
      orderDoc.paymentStatus = "PAID";
    }
  } else if (nextStatus === "RETURNED") {
    orderDoc.paymentStatus = "REFUNDED";
  }

  if (cleanReason) {
    orderDoc.statusReason = cleanReason;
  }

  const adminObjectId =
    adminUserId && mongoose.isValidObjectId(adminUserId)
      ? new mongoose.Types.ObjectId(adminUserId)
      : undefined;

  orderDoc.statusHistory = [
    ...(orderDoc.statusHistory ?? []),
    {
      status: nextStatus,
      note: cleanReason || `Status updated from ${previousStatus} to ${nextStatus}`,
      actor: "ADMIN",
      updatedBy: adminObjectId,
      changedAt: new Date(),
    },
  ];

  await orderDoc.save();

  // Restore inventory strictly once per lifecycle on pre-ship cancel/reject or return completion
  const shouldRestoreStock =
    ((nextStatus === "CANCELLED" || nextStatus === "REJECTED") &&
      (previousStatus === "PENDING" || previousStatus === "CONFIRMED")) ||
    (nextStatus === "RETURNED" &&
      (previousStatus === "DELIVERED" || previousStatus === "RETURN_REQUESTED"));

  if (shouldRestoreStock) {
    const restoreCounts = new Map<string, number>();
    for (const item of orderDoc.items) {
      const pid = item.product.toString();
      restoreCounts.set(pid, (restoreCounts.get(pid) ?? 0) + item.quantity);
    }
    await Promise.all(
      Array.from(restoreCounts.entries()).map(([productId, qty]) =>
        Product.findByIdAndUpdate(productId, { $inc: { stock: qty } }).catch(
          (err) => {
            console.error(
              `Failed to restore stock for product ${productId}:`,
              err
            );
          }
        )
      )
    );
  }

  const serialized = serializeOrder(
    orderDoc.toObject() as IOrder & { _id: mongoose.Types.ObjectId }
  );

  // Record RevenueEntry ledger entries idempotently on delivery / approved return (unique index prevents duplicates)
  if (nextStatus === "DELIVERED") {
    const existingSale = await RevenueEntry.findOne({
      order: orderDoc._id,
      type: "SALE",
    })
      .select("_id")
      .lean();
    if (!existingSale) {
      await RevenueEntry.create({
        order: orderDoc._id,
        amount: orderDoc.total,
        type: "SALE",
        description: `COD order ${serialized.orderNumber} delivered`,
      }).catch((err) => {
        if (!isDuplicateKeyError(err)) {
          console.error("Failed to create SALE revenue entry:", err);
        }
      });
    }
  } else if (nextStatus === "RETURNED") {
    const existingRefund = await RevenueEntry.findOne({
      order: orderDoc._id,
      type: "REFUND",
    })
      .select("_id")
      .lean();
    if (!existingRefund) {
      await RevenueEntry.create({
        order: orderDoc._id,
        amount: -orderDoc.total,
        type: "REFUND",
        description: `COD order ${serialized.orderNumber} returned`,
      }).catch((err) => {
        if (!isDuplicateKeyError(err)) {
          console.error("Failed to create REFUND revenue entry:", err);
        }
      });
    }
  }

  await notifyOrderEvent({
    userId: orderDoc.user.toString(),
    customerEmail: serialized.customerEmail,
    customerName: serialized.shippingAddress.fullName,
    order: serialized,
    previousStatus,
  }).catch(() => undefined);

  return {
    order: serialized,
    statusChanged: true,
  };
}

export async function getAdminOrders(options?: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{
  orders: OrderDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    totalOrders: number;
    pendingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
  };
}> {
  await connectDB();

  const filter: Record<string, unknown> = {};
  const status = options?.status?.trim().toUpperCase();
  if (status && status !== "ALL" && ORDER_STATUSES.includes(status as OrderStatus)) {
    filter.orderStatus = status;
  }

  const search = options?.search?.trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const orClauses: Record<string, unknown>[] = [
      { orderNumber: regex },
      { customerEmail: regex },
      { "shippingAddress.fullName": regex },
      { "items.productName": regex },
    ];
    if (mongoose.isValidObjectId(search)) {
      orClauses.push({ _id: new mongoose.Types.ObjectId(search) });
    }
    filter.$or = orClauses;
  }

  const limit = Math.min(50, Math.max(1, Math.floor(options?.limit ?? 12)));
  const requestedPage = Math.max(1, Math.floor(options?.page ?? 1));

  const [totalCount, statusRows] = await Promise.all([
    Order.countDocuments(filter),
    Order.find({}).select("orderStatus").lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const currentPage = Math.min(requestedPage, totalPages);

  const docs = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * limit)
    .limit(limit)
    .lean();

  let pendingOrders = 0;
  let shippedOrders = 0;
  let deliveredOrders = 0;
  for (const row of statusRows) {
    if (row.orderStatus === "PENDING") pendingOrders += 1;
    else if (row.orderStatus === "SHIPPED") shippedOrders += 1;
    else if (row.orderStatus === "DELIVERED") deliveredOrders += 1;
  }

  return {
    orders: docs.map((doc) => serializeOrder(doc)),
    totalCount,
    currentPage,
    totalPages,
    stats: {
      totalOrders: statusRows.length,
      pendingOrders,
      shippedOrders,
      deliveredOrders,
    },
  };
}

export async function saveUserAddress(
  userId: string,
  address: {
    label?: string;
    fullName: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country?: string;
    isDefault?: boolean;
  }
): Promise<SavedAddressDTO[]> {
  await connectDB();

  const userDoc = await User.findById(userId);
  if (!userDoc) {
    throw new OrderServiceError("User not found.", 404);
  }

  const label = address.label?.trim() || "Home";
  const normalizedStreet = address.street.trim().toLowerCase();
  const normalizedPostal = address.postalCode.trim().toLowerCase();

  const alreadyExists = userDoc.addresses.some(
    (existing) =>
      existing.street.trim().toLowerCase() === normalizedStreet &&
      existing.postalCode.trim().toLowerCase() === normalizedPostal
  );

  if (!alreadyExists) {
    const shouldBeDefault =
      Boolean(address.isDefault) || userDoc.addresses.length === 0;
    if (shouldBeDefault) {
      for (const existing of userDoc.addresses) {
        existing.isDefault = false;
      }
    }

    userDoc.addresses.push({
      label,
      fullName: address.fullName.trim(),
      phone: address.phone.trim(),
      street: address.street.trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      postalCode: address.postalCode.trim(),
      country: address.country?.trim() || "India",
      isDefault: shouldBeDefault,
    } as IAddress);

    await userDoc.save();
  }

  return serializeUserAddresses(userDoc.addresses);
}

export function serializeUserAddresses(
  addresses: Array<IAddress & { _id?: mongoose.Types.ObjectId }>
): SavedAddressDTO[] {
  return (addresses ?? []).map((addr, index) => ({
    id: addr._id?.toString() ?? `addr-${index}`,
    label: addr.label?.trim() || "Address",
    fullName: addr.fullName,
    phone: addr.phone,
    street: addr.street,
    city: addr.city,
    state: addr.state,
    postalCode: addr.postalCode,
    country: addr.country || "India",
    isDefault: Boolean(addr.isDefault),
  }));
}

export async function getUserAccountDashboardData(userId: string) {
  await connectDB();

  const [userDoc, ordersSummary] = await Promise.all([
    User.findById(userId)
      .select("name email phone addresses wishlist isActive createdAt")
      .lean(),
    getUserOrders(userId, { limit: 5, page: 1 }),
  ]);

  return {
    totalOrders: ordersSummary.stats.totalOrders,
    pendingOrders: ordersSummary.stats.pendingOrders,
    deliveredOrders: ordersSummary.stats.deliveredOrders,
    activeOrders: ordersSummary.stats.activeOrders,
    wishlistCount: userDoc?.wishlist?.length ?? 0,
    recentOrders: ordersSummary.orders,
    phone: userDoc?.phone ?? "",
    addresses: serializeUserAddresses(userDoc?.addresses ?? []),
  };
}

export type ReportDateRange = "7d" | "30d" | "90d" | "all";

export function normalizeReportRange(raw?: string | null): ReportDateRange {
  if (raw === "7d" || raw === "30d" || raw === "90d" || raw === "all") {
    return raw;
  }
  return "30d";
}

export function getRangeStartDate(range: ReportDateRange): Date | null {
  if (range === "all") return null;
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

export type RevenueLedgerEntryDTO = {
  id: string;
  orderId: string;
  amount: number;
  type: "SALE" | "REFUND" | "ADJUSTMENT";
  description: string;
  createdAt: string;
};

export async function getAdminRevenueReport(rangeInput?: string | null): Promise<{
  range: ReportDateRange;
  grossSales: number;
  saleCount: number;
  totalRefunds: number;
  refundCount: number;
  totalAdjustments: number;
  netRevenue: number;
  pendingCodPipeline: number;
  totalOrders: number;
  deliveredOrdersCount: number;
  cancelledOrReturnedCount: number;
  activeProductsCount: number;
  statusCounts: Record<string, number>;
  recentLedgerEntries: RevenueLedgerEntryDTO[];
}> {
  await connectDB();

  const range = normalizeReportRange(rangeInput);
  const startDate = getRangeStartDate(range);
  const dateFilter = startDate ? { createdAt: { $gte: startDate } } : {};

  const [ordersInRange, ledgerBreakdown, recentEntries, activeProductsCount] =
    await Promise.all([
      Order.find(dateFilter)
        .select("orderStatus total createdAt")
        .lean(),
      RevenueEntry.aggregate<{
        _id: "SALE" | "REFUND" | "ADJUSTMENT";
        totalAmount: number;
        count: number;
      }>([
        ...(startDate ? [{ $match: { createdAt: { $gte: startDate } } }] : []),
        {
          $group: {
            _id: "$type",
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 },
          },
        },
      ]),
      RevenueEntry.find(dateFilter).sort({ createdAt: -1 }).limit(25).lean(),
      Product.countDocuments({ isActive: true }),
    ]);

  let grossSales = 0;
  let saleCount = 0;
  let totalRefunds = 0;
  let refundCount = 0;
  let totalAdjustments = 0;

  for (const bucket of ledgerBreakdown) {
    if (bucket._id === "SALE") {
      grossSales = bucket.totalAmount;
      saleCount = bucket.count;
    } else if (bucket._id === "REFUND") {
      totalRefunds = Math.abs(bucket.totalAmount);
      refundCount = bucket.count;
    } else if (bucket._id === "ADJUSTMENT") {
      totalAdjustments = bucket.totalAmount;
    }
  }

  const netRevenue = grossSales - totalRefunds + totalAdjustments;

  const statusCounts: Record<string, number> = {};
  for (const status of ORDER_STATUSES) {
    statusCounts[status] = 0;
  }

  let pendingCodPipeline = 0;
  let deliveredOrdersCount = 0;
  let cancelledOrReturnedCount = 0;

  for (const order of ordersInRange) {
    statusCounts[order.orderStatus] = (statusCounts[order.orderStatus] ?? 0) + 1;
    if (order.orderStatus === "DELIVERED") {
      deliveredOrdersCount += 1;
    } else if (
      order.orderStatus === "PENDING" ||
      order.orderStatus === "CONFIRMED" ||
      order.orderStatus === "SHIPPED"
    ) {
      pendingCodPipeline += order.total;
    } else if (
      order.orderStatus === "CANCELLED" ||
      order.orderStatus === "REJECTED" ||
      order.orderStatus === "RETURNED"
    ) {
      cancelledOrReturnedCount += 1;
    }
  }

  return {
    range,
    grossSales,
    saleCount,
    totalRefunds,
    refundCount,
    totalAdjustments,
    netRevenue,
    pendingCodPipeline,
    totalOrders: ordersInRange.length,
    deliveredOrdersCount,
    cancelledOrReturnedCount,
    activeProductsCount,
    statusCounts,
    recentLedgerEntries: recentEntries.map((entry) => ({
      id: entry._id.toString(),
      orderId: entry.order.toString(),
      amount: entry.amount,
      type: entry.type,
      description: entry.description,
      createdAt: new Date(entry.createdAt).toISOString(),
    })),
  };
}
