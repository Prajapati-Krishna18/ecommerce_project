export type NotificationType =
  | "ORDER_PLACED"
  | "ORDER_CONFIRMED"
  | "ORDER_SHIPPED"
  | "ORDER_DELIVERED"
  | "ORDER_CANCELLED"
  | "RETURN_UPDATE"
  | "SYSTEM";

export type NotificationDTO = {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  orderId: string;
  orderNumber: string;
  isRead: boolean;
  readAt: string;
  createdAt: string;
};
