import mongoose from "mongoose";
import type { ContactInquiryDTO, ContactStatus } from "@/lib/contact-types";
import { sendContactAcknowledgementEmail } from "@/lib/email-service";
import { connectDB } from "@/lib/mongodb";
import ContactMessage, {
  CONTACT_STATUSES,
  type IContactMessage,
} from "@/models/ContactMessage";

export class ContactServiceError extends Error {
  statusCode: number;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    statusCode = 400,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "ContactServiceError";
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function serializeContactMessage(
  doc: IContactMessage & { _id: mongoose.Types.ObjectId }
): ContactInquiryDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    phone: doc.phone ?? "",
    subject: doc.subject,
    message: doc.message,
    status: doc.status,
    adminNotes: doc.adminNotes ?? "",
    resolvedAt: doc.resolvedAt ? new Date(doc.resolvedAt).toISOString() : "",
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

export async function submitContactInquiry(input: {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  subject?: unknown;
  message?: unknown;
  idempotencyKey?: unknown;
  userId?: string;
}): Promise<{
  inquiry: ContactInquiryDTO;
  duplicate: boolean;
}> {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const subject =
    typeof input.subject === "string" ? input.subject.trim() : "";
  const message =
    typeof input.message === "string" ? input.message.trim() : "";

  const fieldErrors: Record<string, string> = {};

  if (!name || name.length < 2) {
    fieldErrors.name = "Name must be at least 2 characters.";
  } else if (name.length > 100) {
    fieldErrors.name = "Name cannot exceed 100 characters.";
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Please enter a valid email address.";
  }

  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (
      !/^\+?[0-9\s\-()]{7,25}$/.test(phone) ||
      digits.length < 7 ||
      digits.length > 15
    ) {
      fieldErrors.phone = "Please enter a valid phone number (optional).";
    }
  }

  if (!subject || subject.length < 3) {
    fieldErrors.subject = "Subject must be at least 3 characters.";
  } else if (subject.length > 160) {
    fieldErrors.subject = "Subject cannot exceed 160 characters.";
  }

  if (!message || message.length < 10) {
    fieldErrors.message = "Message must be at least 10 characters.";
  } else if (message.length > 3000) {
    fieldErrors.message = "Message cannot exceed 3000 characters.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstMsg =
      Object.values(fieldErrors)[0] ??
      "Please fix the highlighted contact form fields.";
    throw new ContactServiceError(firstMsg, 400, fieldErrors);
  }

  await connectDB();

  const rawKey =
    typeof input.idempotencyKey === "string" ? input.idempotencyKey.trim() : "";
  const idempotencyKey =
    rawKey.length > 0 && rawKey.length <= 120 ? rawKey : undefined;

  if (idempotencyKey) {
    const existing = await ContactMessage.findOne({ idempotencyKey }).lean();
    if (existing) {
      return {
        inquiry: serializeContactMessage(existing),
        duplicate: true,
      };
    }
  }

  let createdDoc: IContactMessage & { _id: mongoose.Types.ObjectId };
  try {
    const doc = await ContactMessage.create({
      name,
      email,
      phone: phone || undefined,
      subject,
      message,
      status: "NEW",
      idempotencyKey,
      user:
        input.userId && mongoose.isValidObjectId(input.userId)
          ? new mongoose.Types.ObjectId(input.userId)
          : undefined,
    });
    createdDoc = doc.toObject() as IContactMessage & {
      _id: mongoose.Types.ObjectId;
    };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      (error as { code?: number }).code === 11000 &&
      idempotencyKey
    ) {
      const existing = await ContactMessage.findOne({ idempotencyKey }).lean();
      if (existing) {
        return {
          inquiry: serializeContactMessage(existing),
          duplicate: true,
        };
      }
    }
    throw error;
  }

  const dto = serializeContactMessage(createdDoc);

  // Send acknowledgement email safely (never fail inquiry if SMTP is not configured)
  await sendContactAcknowledgementEmail({
    to: dto.email,
    name: dto.name,
    subject: dto.subject,
    inquiryId: dto.id,
  }).catch(() => undefined);

  return {
    inquiry: dto,
    duplicate: false,
  };
}

export async function getAdminContactInquiries(options?: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<{
  inquiries: ContactInquiryDTO[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  stats: {
    total: number;
    newCount: number;
    inProgressCount: number;
    resolvedCount: number;
  };
}> {
  await connectDB();

  const filter: Record<string, unknown> = {};
  const normalizedStatus = options?.status?.trim().toUpperCase();
  if (
    normalizedStatus &&
    CONTACT_STATUSES.includes(normalizedStatus as ContactStatus)
  ) {
    filter.status = normalizedStatus;
  }

  const search = options?.search?.trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { name: regex },
      { email: regex },
      { subject: regex },
      { message: regex },
    ];
  }

  const limit = Math.min(50, Math.max(1, Math.floor(options?.limit ?? 12)));
  const requestedPage = Math.max(1, Math.floor(options?.page ?? 1));

  const [totalCount, statusRows] = await Promise.all([
    ContactMessage.countDocuments(filter),
    ContactMessage.find({}).select("status").lean(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  const currentPage = Math.min(requestedPage, totalPages);

  const docs = await ContactMessage.find(filter)
    .sort({ createdAt: -1 })
    .skip((currentPage - 1) * limit)
    .limit(limit)
    .lean();

  let newCount = 0;
  let inProgressCount = 0;
  let resolvedCount = 0;
  for (const row of statusRows) {
    if (row.status === "NEW") newCount += 1;
    else if (row.status === "IN_PROGRESS") inProgressCount += 1;
    else if (row.status === "RESOLVED") resolvedCount += 1;
  }

  return {
    inquiries: docs.map((doc) => serializeContactMessage(doc)),
    totalCount,
    currentPage,
    totalPages,
    stats: {
      total: statusRows.length,
      newCount,
      inProgressCount,
      resolvedCount,
    },
  };
}

export async function getAdminContactInquiryById(
  id: string
): Promise<ContactInquiryDTO | null> {
  if (!mongoose.isValidObjectId(id)) {
    return null;
  }

  await connectDB();
  const doc = await ContactMessage.findById(id).lean();
  return doc ? serializeContactMessage(doc) : null;
}

export async function updateAdminContactInquiry(
  id: string,
  updates: {
    status?: unknown;
    adminNotes?: unknown;
  }
): Promise<ContactInquiryDTO> {
  if (!mongoose.isValidObjectId(id)) {
    throw new ContactServiceError("Invalid inquiry ID.", 400);
  }

  await connectDB();

  const doc = await ContactMessage.findById(id);
  if (!doc) {
    throw new ContactServiceError("Contact inquiry not found.", 404);
  }

  if (typeof updates.status === "string") {
    const normalized = updates.status.trim().toUpperCase();
    if (!CONTACT_STATUSES.includes(normalized as ContactStatus)) {
      throw new ContactServiceError(
        "Status must be NEW, IN_PROGRESS, or RESOLVED.",
        400
      );
    }
    doc.status = normalized as ContactStatus;
    if (normalized === "RESOLVED" && !doc.resolvedAt) {
      doc.resolvedAt = new Date();
    } else if (normalized !== "RESOLVED") {
      doc.resolvedAt = undefined;
    }
  }

  if (typeof updates.adminNotes === "string") {
    doc.adminNotes = updates.adminNotes.trim().slice(0, 1000);
  }

  await doc.save();

  return serializeContactMessage(
    doc.toObject() as IContactMessage & { _id: mongoose.Types.ObjectId }
  );
}
