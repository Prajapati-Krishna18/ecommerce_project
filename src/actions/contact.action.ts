"use server";

import { headers } from "next/headers";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ContactServiceError, submitContactInquiry } from "@/lib/contact-service";
import type { ContactInquiryDTO } from "@/lib/contact-types";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import {
  contactSchema,
  zodFieldErrors,
  type ContactFormInput,
} from "@/lib/validation";

export async function submitContactAction(
  input: ContactFormInput & { idempotencyKey?: string }
): Promise<{
  ok: boolean;
  inquiry?: ContactInquiryDTO;
  duplicate?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}> {
  const reqHeaders = await headers();
  const clientIp = getClientIpFromHeaders(reqHeaders);
  const rate = checkRateLimit({
    key: `contact:${clientIp}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });

  if (!rate.allowed) {
    return {
      ok: false,
      error: `Too many contact inquiries. Please wait ${rate.retryAfterSeconds} seconds before submitting again.`,
    };
  }

  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error);
    return {
      ok: false,
      error:
        Object.values(fieldErrors)[0] ?? "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  try {
    const user = await getCurrentUser();
    const result = await submitContactInquiry({
      ...parsed.data,
      idempotencyKey: input.idempotencyKey,
      userId: user?.id,
    });

    return {
      ok: true,
      inquiry: result.inquiry,
      duplicate: result.duplicate,
    };
  } catch (error) {
    if (error instanceof ContactServiceError) {
      return {
        ok: false,
        error: error.message,
        fieldErrors: error.fieldErrors,
      };
    }
    console.error("submitContactAction error:", error);
    return {
      ok: false,
      error: "Unable to submit your inquiry right now.",
    };
  }
}
