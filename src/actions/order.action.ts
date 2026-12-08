"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth-helpers";
import {
  createCodOrderForUser,
  OrderServiceError,
  transitionUserOrderStatus,
  type OrderDTO,
} from "@/lib/orders-service";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  checkoutSchema,
  orderCustomerActionSchema,
  zodFieldErrors,
  type CheckoutFormInput,
} from "@/lib/validation";

export async function createCodOrderAction(
  input: CheckoutFormInput & { idempotencyKey?: string }
): Promise<{
  ok: boolean;
  order?: OrderDTO;
  duplicate?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const rate = checkRateLimit({
    key: `order-create:${user.id}`,
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!rate.allowed) {
    return {
      ok: false,
      error: `Too many order requests. Please try again in ${rate.retryAfterSeconds} seconds.`,
    };
  }

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error:
        Object.values(fieldErrors)[0] ??
        "Please fix the highlighted delivery details.",
      fieldErrors,
    };
  }

  try {
    const result = await createCodOrderForUser(user.id, {
      paymentMethod: "COD",
      idempotencyKey: input.idempotencyKey,
      saveAddress: parsed.data.saveAddress,
      shippingAddress: {
        fullName: parsed.data.fullName,
        customerEmail: parsed.data.customerEmail,
        phone: parsed.data.phone,
        street: parsed.data.street,
        city: parsed.data.city,
        state: parsed.data.state,
        postalCode: parsed.data.postalCode,
        country: parsed.data.country,
        deliveryInstructions: parsed.data.deliveryInstructions,
      },
    });

    revalidatePath("/cart");
    revalidatePath("/orders");
    revalidatePath("/account");
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/reports");

    return {
      ok: true,
      order: result.order,
      duplicate: result.duplicate,
    };
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return {
        ok: false,
        error: error.message,
        fieldErrors: error.fieldErrors,
      };
    }
    console.error("createCodOrderAction error:", error);
    return { ok: false, error: "Unable to place your order right now." };
  }
}

export async function customerOrderTransitionAction(
  orderId: string,
  input: { action: "CANCEL" | "REQUEST_RETURN"; reason?: string }
): Promise<{
  ok: boolean;
  order?: OrderDTO;
  error?: string;
}> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const parsed = orderCustomerActionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid order action payload." };
  }

  try {
    const order = await transitionUserOrderStatus(
      user.id,
      orderId,
      parsed.data.action,
      parsed.data.reason
    );

    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/account");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/reports");

    return { ok: true, order };
  } catch (error) {
    if (error instanceof OrderServiceError) {
      return { ok: false, error: error.message };
    }
    console.error("customerOrderTransitionAction error:", error);
    return { ok: false, error: "Unable to update order right now." };
  }
}
