"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { contactSchema, type ContactFormInput } from "@/lib/validation";

function createInquiryKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `inq-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function ContactForm() {
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [idempotencyKey, setIdempotencyKey] = useState<string>("");

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      subject: "",
      message: "",
    },
  });

  const messageValue = useWatch({ control, name: "message" }) ?? "";

  const onSubmit = async (values: ContactFormInput) => {
    const activeKey = idempotencyKey || createInquiryKey();
    if (!idempotencyKey) {
      setIdempotencyKey(activeKey);
    }

    setStatusBanner(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          subject: values.subject.trim(),
          message: values.message.trim(),
          idempotencyKey: activeKey,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        message?: string;
        inquiry?: { id: string };
        error?: string;
        fieldErrors?: Partial<Record<keyof ContactFormInput, string>>;
      } | null;

      if (!res.ok || !payload?.inquiry) {
        if (payload?.fieldErrors) {
          for (const [key, msg] of Object.entries(payload.fieldErrors)) {
            if (msg) {
              setError(key as keyof ContactFormInput, {
                type: "server",
                message: msg,
              });
            }
          }
        }
        setStatusBanner({
          type: "error",
          text:
            payload?.error ??
            "Unable to submit your inquiry right now. Please try again.",
        });
        setIdempotencyKey(createInquiryKey());
        return;
      }

      const refCode = payload.inquiry.id.slice(-8).toUpperCase();
      setStatusBanner({
        type: "success",
        text: `Thank you! Your inquiry (Reference #${refCode}) has been saved. Our support team will review it shortly.`,
      });
      reset();
      setIdempotencyKey(createInquiryKey());
    } catch {
      setStatusBanner({
        type: "error",
        text: "Network error while sending your inquiry. Please retry safely.",
      });
    }
  };

  return (
    <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-amber-600">
          Send a Message
        </p>
        <h2 className="mt-2 text-2xl font-bold text-[#18181B]">
          Contact Support
        </h2>
        <p className="mt-1.5 text-sm text-[#71717A]">
          Fill out the form below to submit an inquiry directly to NOVA Store
          support.
        </p>
      </div>

      {statusBanner && (
        <div
          role={statusBanner.type === "error" ? "alert" : "status"}
          className={`mb-6 rounded-xl border px-4 py-3 text-sm font-medium ${
            statusBanner.type === "success"
              ? "border-[#FBBF24] bg-amber-50 text-[#18181B]"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {statusBanner.text}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Customer Name <span className="text-red-600">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              maxLength={100}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              placeholder="Enter your full name"
              {...register("name")}
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.name
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.name && (
              <p
                id="contact-name-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-600"
              >
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Email Address <span className="text-red-600">*</span>
            </label>
            <input
              id="contact-email"
              type="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "contact-email-error" : undefined}
              placeholder="you@example.com"
              {...register("email")}
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.email
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.email && (
              <p
                id="contact-email-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-600"
              >
                {errors.email.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-phone"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Phone Number{" "}
              <span className="text-xs font-normal text-[#71717A]">
                (Optional)
              </span>
            </label>
            <input
              id="contact-phone"
              type="tel"
              maxLength={25}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "contact-phone-error" : undefined}
              placeholder="+91 98765 43210"
              {...register("phone")}
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.phone
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.phone && (
              <p
                id="contact-phone-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-600"
              >
                {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Subject <span className="text-red-600">*</span>
            </label>
            <input
              id="contact-subject"
              type="text"
              maxLength={160}
              aria-invalid={Boolean(errors.subject)}
              aria-describedby={
                errors.subject ? "contact-subject-error" : undefined
              }
              placeholder="Order inquiry, product question, or feedback"
              {...register("subject")}
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.subject
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.subject && (
              <p
                id="contact-subject-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-red-600"
              >
                {errors.subject.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="contact-message"
              className="block text-sm font-semibold text-[#18181B]"
            >
              Message <span className="text-red-600">*</span>
            </label>
            <span className="text-xs text-[#71717A]">
              {messageValue.length}/3000
            </span>
          </div>
          <textarea
            id="contact-message"
            rows={5}
            maxLength={3000}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "contact-message-error" : undefined
            }
            placeholder="How can we help you today?"
            {...register("message")}
            className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
              errors.message
                ? "border-red-400 focus:border-red-500"
                : "border-[#E4E4E7] focus:border-[#FBBF24]"
            }`}
          />
          {errors.message && (
            <p
              id="contact-message-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-red-600"
            >
              {errors.message.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-[#FBBF24] px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Submitting Inquiry..." : "Submit Inquiry →"}
        </button>
      </form>
    </div>
  );
}
