import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import {
  sendOrderCancelledEmail,
  sendOrderConfirmationEmail,
  sendOrderDeliveredEmail,
  sendOrderShippedEmail,
  sendReturnStatusEmail,
} from "@/lib/email-service";
import type { OrderStatus } from "@/lib/order-status";
import type { OrderDTO } from "@/lib/orders-service";
import type {
  NotificationDTO,
  NotificationType,
} from "@/lib/notifications-types";
import Notification, { type INotification } from "@/models/Notification";

function serializeNotification(
  doc: INotification & { _id: mongoose.Types.ObjectId }
): NotificationDTO {
  return {
    id: doc._id.toString(),
    title: doc.title,
    message: doc.message,
    type: doc.type,
    orderId: doc.order ? doc.order.toString() : "",
    orderNumber: doc.orderNumber ?? "",
    isRead: Boolean(doc.isRead),
    readAt: doc.readAt ? new Date(doc.readAt).toISOString() : "",
    createdAt: new Date(doc.createdAt).toISOString(),
  };
}

export async function createNotificationSafe(params: {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  orderId?: string;
  orderNumber?: string;
  dedupeKey?: string;
}): Promise<NotificationDTO | null> {
  if (!mongoose.isValidObjectId(params.userId)) {
    return null;
  }

  try {
    await connectDB();

    if (params.dedupeKey) {
      const existing = await Notification.findOne({
        user: new mongoose.Types.ObjectId(params.userId),
        dedupeKey: params.dedupeKey,
      }).lean();
      if (existing) {
        return serializeNotification(existing);
      }
    }

    const doc = await Notification.create({
      user: new mongoose.Types.ObjectId(params.userId),
      title: params.title,
      message: params.message,
      type: params.type,
      order:
        params.orderId && mongoose.isValidObjectId(params.orderId)
          ? new mongoose.Types.ObjectId(params.orderId)
          : undefined,
      orderNumber: params.orderNumber,
      isRead: false,
      dedupeKey: params.dedupeKey,
    });

    return serializeNotification(
      doc.toObject() as INotification & { _id: mongoose.Types.ObjectId }
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      (error as { code?: number }).code === 11000
    ) {
      return null;
    }
    console.error("Failed to create notification:", error);
    return null;
  }
}

export async function notifyOrderEvent(params: {
  userId: string;
  customerEmail?: string;
  customerName?: string;
  order: OrderDTO;
  previousStatus?: OrderStatus;
}): Promise<void> {
  const { userId, order, previousStatus } = params;
  const currentStatus = order.orderStatus;

  // Trigger only on new order creation or an actual status transition
  if (previousStatus !== undefined && previousStatus === currentStatus) {
    return;
  }

  const recipientEmail =
    params.customerEmail?.trim() || order.customerEmail?.trim() || "";
  const recipientName =
    params.customerName?.trim() || order.shippingAddress.fullName || "Customer";

  let type: NotificationType | null = null;
  let title = "";
  let message = "";

  if (previousStatus === undefined && currentStatus === "PENDING") {
    type = "ORDER_PLACED";
    title = `Order Placed (${order.orderNumber})`;
    message = `Your Cash on Delivery order ${order.orderNumber} for ₹${order.total.toLocaleString("en-IN")} has been received.`;
  } else if (currentStatus === "CONFIRMED") {
    type = "ORDER_CONFIRMED";
    title = `Order Confirmed (${order.orderNumber})`;
    message = `Your order ${order.orderNumber} has been confirmed and is being prepared for dispatch.`;
  } else if (currentStatus === "SHIPPED") {
    type = "ORDER_SHIPPED";
    title = `Order Shipped (${order.orderNumber})`;
    message = `Your order ${order.orderNumber} is on the way. Prepare ₹${order.total.toLocaleString("en-IN")} for Cash on Delivery.`;
  } else if (currentStatus === "DELIVERED") {
    type = "ORDER_DELIVERED";
    title = `Order Delivered (${order.orderNumber})`;
    message = `Your order ${order.orderNumber} has been delivered. You can now submit product reviews.`;
  } else if (currentStatus === "CANCELLED") {
    type = "ORDER_CANCELLED";
    title = `Order Cancelled (${order.orderNumber})`;
    message = `Your order ${order.orderNumber} has been cancelled.`;
  } else if (currentStatus === "RETURN_REQUESTED") {
    type = "RETURN_UPDATE";
    title = `Return Requested (${order.orderNumber})`;
    message = `Your return request for order ${order.orderNumber} has been submitted for review.`;
  } else if (currentStatus === "RETURNED") {
    type = "RETURN_UPDATE";
    title = `Return Approved (${order.orderNumber})`;
    message = `Your return for order ${order.orderNumber} has been approved and processed.`;
  } else if (currentStatus === "RETURN_REJECTED") {
    type = "RETURN_UPDATE";
    title = `Return Rejected (${order.orderNumber})`;
    message = `Your return request for order ${order.orderNumber} was rejected.${order.statusReason ? ` Reason: ${order.statusReason}` : ""}`;
  }

  if (type) {
    await createNotificationSafe({
      userId,
      title,
      message,
      type,
      orderId: order.id,
      orderNumber: order.orderNumber,
      dedupeKey: `order:${order.id}:${currentStatus}`,
    });
  }

  // Send corresponding email gracefully (never throw on failure or missing SMTP)
  if (!recipientEmail) return;

  try {
    if (previousStatus === undefined && currentStatus === "PENDING") {
      await sendOrderConfirmationEmail({
        to: recipientEmail,
        customerName: recipientName,
        order,
      });
    } else if (currentStatus === "SHIPPED") {
      await sendOrderShippedEmail({
        to: recipientEmail,
        customerName: recipientName,
        order,
      });
    } else if (currentStatus === "DELIVERED") {
      await sendOrderDeliveredEmail({
        to: recipientEmail,
        customerName: recipientName,
        order,
      });
    } else if (currentStatus === "CANCELLED") {
      await sendOrderCancelledEmail({
        to: recipientEmail,
        customerName: recipientName,
        order,
      });
    } else if (
      currentStatus === "RETURN_REQUESTED" ||
      currentStatus === "RETURNED" ||
      currentStatus === "RETURN_REJECTED"
    ) {
      await sendReturnStatusEmail({
        to: recipientEmail,
        customerName: recipientName,
        order,
      });
    }
  } catch (err) {
    console.error("Non-blocking order email notification error:", err);
  }
}

export async function getUserNotifications(
  userId: string,
  options?: {
    filter?: "all" | "unread";
    page?: number;
    limit?: number;
  }
): Promise<{
  notifications: NotificationDTO[];
  unreadCount: number;
  totalCount: number;
  currentPage: number;
  totalPages: number;
}> {
  if (!mongoose.isValidObjectId(userId)) {
    return {
      notifications: [],
      unreadCount: 0,
      totalCount: 0,
      currentPage: 1,
      totalPages: 1,
    };
  }

  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const query: Record<string, unknown> = { user: userObjectId };
  if (options?.filter === "unread") {
    query.isRead = false;
  }

  const limit = Math.min(50, Math.max(1, Math.floor(options?.limit ?? 20)));
  const requestedPage = Math.max(1, Math.floor(options?.page ?? 1));

  const [totalCount, unreadCount] = await Promise.all([
    Notification.countDocuments(query),
    Notification.countDocuments({ user: userObjectId, isRead: false }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const currentPage = Math.min(requestedPage, totalPages);

  const docs = await Notification.find(query)
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * limit)
    .limit(limit)
    .lean();

  return {
    notifications: docs.map((doc) => serializeNotification(doc)),
    unreadCount,
    totalCount,
    currentPage,
    totalPages,
  };
}

export async function markNotificationRead(
  userId: string,
  notificationId: string
): Promise<{
  notification: NotificationDTO | null;
  unreadCount: number;
}> {
  if (
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(notificationId)
  ) {
    return { notification: null, unreadCount: 0 };
  }

  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const updated = await Notification.findOneAndUpdate(
    {
      _id: new mongoose.Types.ObjectId(notificationId),
      user: userObjectId,
    },
    {
      $set: {
        isRead: true,
        readAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  const unreadCount = await Notification.countDocuments({
    user: userObjectId,
    isRead: false,
  });

  return {
    notification: updated ? serializeNotification(updated) : null,
    unreadCount,
  };
}

export async function markAllNotificationsRead(userId: string): Promise<{
  modifiedCount: number;
  unreadCount: number;
}> {
  if (!mongoose.isValidObjectId(userId)) {
    return { modifiedCount: 0, unreadCount: 0 };
  }

  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const result = await Notification.updateMany(
    { user: userObjectId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return {
    modifiedCount: result.modifiedCount ?? 0,
    unreadCount: 0,
  };
}

export async function deleteUserNotification(
  userId: string,
  notificationId: string
): Promise<{
  deleted: boolean;
  unreadCount: number;
}> {
  if (
    !mongoose.isValidObjectId(userId) ||
    !mongoose.isValidObjectId(notificationId)
  ) {
    return { deleted: false, unreadCount: 0 };
  }

  await connectDB();

  const userObjectId = new mongoose.Types.ObjectId(userId);
  const deletedDoc = await Notification.findOneAndDelete({
    _id: new mongoose.Types.ObjectId(notificationId),
    user: userObjectId,
  }).lean();

  const unreadCount = await Notification.countDocuments({
    user: userObjectId,
    isRead: false,
  });

  return {
    deleted: Boolean(deletedDoc),
    unreadCount,
  };
}
