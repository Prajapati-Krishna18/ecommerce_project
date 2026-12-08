export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "REJECTED",
  "RETURN_REQUESTED",
  "RETURNED",
  "RETURN_REJECTED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ["COD"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const USER_CANCELLABLE_STATUSES: readonly OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
];

export const USER_RETURNABLE_STATUSES: readonly OrderStatus[] = ["DELIVERED"];

export function canUserCancelOrder(status: OrderStatus): boolean {
  return USER_CANCELLABLE_STATUSES.includes(status);
}

export function canUserRequestReturn(status: OrderStatus): boolean {
  return USER_RETURNABLE_STATUSES.includes(status);
}

export const ORDER_STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  PENDING: "border border-[#FBBF24] bg-amber-50 text-amber-800",
  CONFIRMED: "border border-amber-300 bg-amber-100/70 text-amber-900",
  SHIPPED: "border border-blue-200 bg-blue-50 text-blue-700",
  DELIVERED: "border border-emerald-200 bg-emerald-50 text-emerald-700",
  CANCELLED: "border border-red-200 bg-red-50 text-red-700",
  REJECTED: "border border-red-200 bg-red-50 text-red-700",
  RETURN_REQUESTED: "border border-orange-200 bg-orange-50 text-orange-700",
  RETURNED: "border border-zinc-300 bg-[#F8F8F8] text-[#18181B]",
  RETURN_REJECTED: "border border-red-200 bg-red-50 text-red-700",
};

export function formatOrderStatusLabel(status: OrderStatus): string {
  return status.replaceAll("_", " ");
}
