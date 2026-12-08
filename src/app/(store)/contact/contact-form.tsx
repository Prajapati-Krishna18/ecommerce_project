"use client";

import { useRef, useState, type FormEvent } from "react";

type ContactFieldErrors = {
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const idempotencyKeyRef = useRef<string>("");
  const isSubmittingRef = useRef(false);

  const validateClient = (): ContactFieldErrors => {
    const nextErrors: ContactFieldErrors = {};

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (!cleanName || cleanName.length < 2) {
      nextErrors.name = "Customer name must be at least 2 characters.";
    }

    if (!cleanEmail || !EMAIL_PATTERN.test(cleanEmail)) {
      nextErrors.email = "Please enter a valid email address.";
    }

    if (cleanPhone) {
      const digits = cleanPhone.replace(/\D/g, "");
      if (
        !/^\+?[0-9\s\-()]{7,25}$/.test(cleanPhone) ||
        digits.length < 7 ||
        digits.length > 15
      ) {
        nextErrors.phone = "Please enter a valid phone number (optional).";
      }
    }

    if (!cleanSubject || cleanSubject.length < 3) {
      nextErrors.subject = "Subject must be at least 3 characters.";
    }

    if (!cleanMessage || cleanMessage.length < 10) {
      nextErrors.message = "Message must be at least 10 characters.";
    } else if (cleanMessage.length > 3000) {
      nextErrors.message = "Message cannot exceed 3000 characters.";
    }

    return nextErrors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setStatusBanner({
        type: "error",
        text: "Please fix the highlighted fields before submitting.",
      });
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createInquiryKey();
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrors({});
    setStatusBanner(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim(),
          message: message.trim(),
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        message?: string;
        inquiry?: { id: string };
        error?: string;
        fieldErrors?: ContactFieldErrors;
      } | null;

      if (!res.ok || !payload?.inquiry) {
        if (payload?.fieldErrors) {
          setErrors(payload.fieldErrors);
        }
        setStatusBanner({
          type: "error",
          text:
            payload?.error ??
            "Unable to submit your inquiry right now. Please try again.",
        });
        idempotencyKeyRef.current = createInquiryKey();
        return;
      }

      const refCode = payload.inquiry.id.slice(-8).toUpperCase();
      setStatusBanner({
        type: "success",
        text: `Thank you! Your inquiry (Reference #${refCode}) has been saved. Our support team will review it shortly.`,
      });
      setName("");
      setEmail("");
      setPhone("");
      setSubject("");
      setMessage("");
      idempotencyKeyRef.current = createInquiryKey();
    } catch {
      setStatusBanner({
        type: "error",
        text: "Network error while sending your inquiry. Please retry safely.",
      });
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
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

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
              name="name"
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              aria-invalid={Boolean(errors.name)}
              placeholder="Enter your full name"
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.name
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.name}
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
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              aria-invalid={Boolean(errors.email)}
              placeholder="you@example.com"
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.email
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.email && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.email}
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
              name="phone"
              type="tel"
              maxLength={25}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setErrors((prev) => ({ ...prev, phone: undefined }));
              }}
              aria-invalid={Boolean(errors.phone)}
              placeholder="+91 98765 43210"
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.phone
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.phone && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.phone}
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
              name="subject"
              type="text"
              required
              maxLength={160}
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
              aria-invalid={Boolean(errors.subject)}
              placeholder="Order inquiry, product question, or feedback"
              className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
                errors.subject
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E4E4E7] focus:border-[#FBBF24]"
              }`}
            />
            {errors.subject && (
              <p className="mt-1.5 text-xs font-medium text-red-600">
                {errors.subject}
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
              {message.length}/3000
            </span>
          </div>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            required
            maxLength={3000}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setErrors((prev) => ({ ...prev, message: undefined }));
            }}
            aria-invalid={Boolean(errors.message)}
            placeholder="How can we help you today?"
            className={`mt-2 w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#18181B] outline-none transition placeholder:text-[#71717A] ${
              errors.message
                ? "border-red-400 focus:border-red-500"
                : "border-[#E4E4E7] focus:border-[#FBBF24]"
            }`}
          />
          {errors.message && (
            <p className="mt-1.5 text-xs font-medium text-red-600">
              {errors.message}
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
