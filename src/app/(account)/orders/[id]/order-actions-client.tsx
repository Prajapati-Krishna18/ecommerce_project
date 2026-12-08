"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  canUserCancelOrder,
  canUserRequestReturn,
  getReturnWindowRemainingDays,
  RETURN_WINDOW_DAYS,
  USER_RETURNABLE_STATUSES,
  type OrderStatus,
} from "@/lib/order-status";

type OrderActionsClientProps = {
  orderId: string;
  orderStatus: OrderStatus;
  deliveredAt?: string | null;
};

export default function OrderActionsClient({
  orderId,
  orderStatus,
  deliveredAt,
}: OrderActionsClientProps) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [showConfirm, setShowConfirm] = useState<
    "CANCEL" | "REQUEST_RETURN" | null
  >(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const allowCancel = canUserCancelOrder(orderStatus);
  const isDelivered = USER_RETURNABLE_STATUSES.includes(orderStatus);
  const allowReturn = canUserRequestReturn(orderStatus, deliveredAt);
  const remainingReturnDays = isDelivered
    ? getReturnWindowRemainingDays(deliveredAt)
    : null;

  if (!allowCancel && !isDelivered && !successMessage) {
    return null;
  }

  const handleSubmitAction = async () => {
    if (!showConfirm || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: showConfirm,
          reason: reason.trim(),
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!res.ok) {
        setErrorMessage(
          payload?.error ?? "Unable to process your request right now."
        );
        return;
      }

      setSuccessMessage(
        showConfirm === "CANCEL"
          ? "Order cancelled successfully."
          : "Return request submitted successfully."
      );
      setShowConfirm(null);
      setReason("");
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating order status.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#E4E4E7] bg-white p-6">
      <h3 className="font-bold text-[#18181B]">Order Actions</h3>
      <p className="mt-1.5 text-xs leading-5 text-[#71717A]">
        {allowCancel
          ? "You may cancel this order before it is shipped."
          : allowReturn
            ? `Returns accepted within ${RETURN_WINDOW_DAYS} days of delivery${
                remainingReturnDays !== null
                  ? ` (${remainingReturnDays} day${remainingReturnDays === 1 ? "" : "s"} remaining).`
                  : "."
              }`
            : `The ${RETURN_WINDOW_DAYS}-day return window for this order has expired.`}
      </p>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700"
        >
          {successMessage}
        </div>
      )}

      {showConfirm ? (
        <div className="mt-4 space-y-3 rounded-xl border border-[#E4E4E7] bg-[#F8F8F8] p-4">
          <p className="text-xs font-bold text-[#18181B]">
            {showConfirm === "CANCEL"
              ? "Confirm Order Cancellation"
              : "Request Order Return"}
          </p>
          <textarea
            rows={2}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Optional reason..."
            className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-xs text-[#18181B] outline-none focus:border-[#FBBF24]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitAction}
              className="rounded-lg bg-[#FBBF24] px-4 py-2 text-xs font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
            >
              {isSubmitting ? "Processing..." : "Confirm"}
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                setShowConfirm(null);
                setReason("");
              }}
              className="rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-xs font-semibold text-[#71717A] transition hover:text-[#18181B]"
            >
              Keep Order
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-3">
          {allowCancel && (
            <button
              type="button"
              onClick={() => setShowConfirm("CANCEL")}
              className="w-full rounded-lg border border-red-200 bg-white px-4 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
            >
              Cancel Order
            </button>
          )}
          {allowReturn && (
            <button
              type="button"
              onClick={() => setShowConfirm("REQUEST_RETURN")}
              className="w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-xs font-bold text-[#18181B] transition hover:border-[#FBBF24] hover:bg-amber-50"
            >
              Request Return
            </button>
          )}
        </div>
      )}
    </section>
  );
}
