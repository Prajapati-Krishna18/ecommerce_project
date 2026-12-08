import nodemailer, { type Transporter } from "nodemailer";
import type { OrderDTO } from "@/lib/orders-service";

export type EmailSendResult = {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  messageId?: string;
};

type GlobalEmailState = {
  transporter: Transporter | null;
  transporterKey: string;
  sentKeys: Map<string, number>;
};

declare global {
  var novaEmailState: GlobalEmailState | undefined;
}

const emailState: GlobalEmailState = globalThis.novaEmailState ?? {
  transporter: null,
  transporterKey: "",
  sentKeys: new Map<string, number>(),
};

globalThis.novaEmailState = emailState;

const DEDUPE_TTL_MS = 10 * 60 * 1000;

function pruneSentKeys() {
  const now = Date.now();
  for (const [key, timestamp] of emailState.sentKeys.entries()) {
    if (now - timestamp > DEDUPE_TTL_MS) {
      emailState.sentKeys.delete(key);
    }
  }
  if (emailState.sentKeys.size > 500) {
    const oldest = Array.from(emailState.sentKeys.keys()).slice(0, 100);
    for (const key of oldest) {
      emailState.sentKeys.delete(key);
    }
  }
}

export function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() ?? "";
  const portRaw = process.env.SMTP_PORT?.trim() ?? "587";
  const port = Number.parseInt(portRaw, 10);
  const user = process.env.SMTP_USER?.trim() ?? "";
  const pass = process.env.SMTP_PASSWORD?.trim() ?? "";
  const from =
    process.env.EMAIL_FROM?.trim() || (user ? `NOVA Store <${user}>` : "");

  const isPlaceholder =
    !host ||
    host === "smtp.example.com" ||
    !user ||
    user === "your_smtp_username" ||
    !pass ||
    pass === "your_smtp_password" ||
    !Number.isFinite(port);

  return {
    configured: !isPlaceholder,
    host,
    port: Number.isFinite(port) ? port : 587,
    secure: port === 465,
    user,
    pass,
    from,
  };
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig().configured;
}

function getStoreBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.NEXTAUTH_URL?.trim() ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

function getTransporter(): Transporter | null {
  const cfg = getSmtpConfig();
  if (!cfg.configured) {
    return null;
  }

  const key = `${cfg.host}:${cfg.port}:${cfg.user}`;
  if (!emailState.transporter || emailState.transporterKey !== key) {
    emailState.transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });
    emailState.transporterKey = key;
  }

  return emailState.transporter;
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderNovaEmailLayout(params: {
  preheader: string;
  badge: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const safePreheader = escapeHtml(params.preheader);
  const safeBadge = escapeHtml(params.badge);
  const safeHeading = escapeHtml(params.heading);
  const safeCtaLabel = params.ctaLabel ? escapeHtml(params.ctaLabel) : "";
  const safeCtaUrl = params.ctaUrl ? escapeHtml(params.ctaUrl) : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8F8F8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181B;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F8F8F8;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E4E4E7;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #E4E4E7;background-color:#FFFFFF;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-size:22px;font-weight:900;letter-spacing:-0.8px;color:#18181B;">
                    NOVA<span style="color:#FBBF24;">.</span>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;background-color:#FFFBEB;border:1px solid #FBBF24;color:#92400E;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;padding:4px 10px;border-radius:999px;">
                      ${safeBadge}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.3;font-weight:700;color:#18181B;">
                ${safeHeading}
              </h1>
              <div style="font-size:14px;line-height:1.65;color:#71717A;">
                ${params.bodyHtml}
              </div>
              ${
                safeCtaLabel && safeCtaUrl
                  ? `<div style="margin-top:24px;">
                      <a href="${safeCtaUrl}" style="display:inline-block;background-color:#FBBF24;color:#000000;text-decoration:none;font-size:13px;font-weight:700;padding:12px 22px;border-radius:10px;">
                        ${safeCtaLabel}
                      </a>
                    </div>`
                  : ""
              }
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background-color:#F8F8F8;border-top:1px solid #E4E4E7;font-size:12px;line-height:1.5;color:#71717A;">
              NOVA Store Customer Communications • You are receiving this service email regarding your NOVA Store account or inquiry.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  dedupeKey?: string;
}): Promise<EmailSendResult> {
  const recipient = params.to.trim();
  if (!recipient) {
    return {
      sent: false,
      skipped: true,
      reason: "Missing recipient email address.",
    };
  }

  if (params.dedupeKey) {
    pruneSentKeys();
    if (emailState.sentKeys.has(params.dedupeKey)) {
      return {
        sent: false,
        skipped: true,
        reason: "Duplicate email suppressed by dedupeKey.",
      };
    }
  }

  const cfg = getSmtpConfig();
  const transporter = getTransporter();

  if (!cfg.configured || !transporter) {
    return {
      sent: false,
      skipped: true,
      reason:
        "SMTP credentials are not configured (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD).",
    };
  }

  try {
    const info = await transporter.sendMail({
      from: cfg.from,
      to: recipient,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    if (params.dedupeKey) {
      emailState.sentKeys.set(params.dedupeKey, Date.now());
    }

    return {
      sent: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("SMTP sendMail failure:", error);
    return {
      sent: false,
      skipped: false,
      reason:
        error instanceof Error
          ? error.message
          : "Failed to deliver email via SMTP.",
    };
  }
}

export async function sendWelcomeEmail(params: {
  to: string;
  name: string;
}): Promise<EmailSendResult> {
  const safeName = escapeHtml(params.name || "Customer");
  const baseUrl = getStoreBaseUrl();

  const html = renderNovaEmailLayout({
    preheader: "Welcome to NOVA Store — your account is ready.",
    badge: "Welcome",
    heading: `Welcome to NOVA Store, ${safeName}`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Thank you for creating your account with NOVA Store.</p>
      <p style="margin:0 0 12px 0;">You can now save wishlist favorites, manage delivery addresses, place Cash on Delivery orders, and track shipments in real time.</p>
    `,
    ctaLabel: "Explore Products →",
    ctaUrl: `${baseUrl}/products`,
  });

  const text = `Welcome to NOVA Store, ${params.name}!\nYour account is ready. Browse products at ${baseUrl}/products.`;

  return sendTransactionalEmail({
    to: params.to,
    subject: "Welcome to NOVA Store",
    html,
    text,
    dedupeKey: `welcome:${params.to.toLowerCase()}`,
  });
}

function renderOrderItemsHtml(order: OrderDTO): string {
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #E4E4E7;color:#18181B;font-size:13px;">
          <strong>${escapeHtml(item.productName)}</strong><br/>
          <span style="color:#71717A;font-size:12px;">${escapeHtml(item.variant)} × ${item.quantity}</span>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #E4E4E7;color:#18181B;font-size:13px;font-weight:600;">
          ₹${item.itemSubtotal.toLocaleString("en-IN")}
        </td>
      </tr>`
    )
    .join("");

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-top:1px solid #E4E4E7;">
      ${rows}
      <tr>
        <td style="padding:10px 0 4px 0;font-size:13px;color:#71717A;">Subtotal</td>
        <td align="right" style="padding:10px 0 4px 0;font-size:13px;color:#18181B;font-weight:600;">₹${order.subtotal.toLocaleString("en-IN")}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#71717A;">Delivery Charge</td>
        <td align="right" style="padding:4px 0;font-size:13px;color:#18181B;font-weight:600;">${
          order.shippingCharge === 0
            ? "FREE"
            : `₹${order.shippingCharge.toLocaleString("en-IN")}`
        }</td>
      </tr>
      <tr>
        <td style="padding:10px 0 0 0;border-top:1px solid #E4E4E7;font-size:14px;color:#18181B;font-weight:700;">Total (${escapeHtml(order.paymentMethod)})</td>
        <td align="right" style="padding:10px 0 0 0;border-top:1px solid #E4E4E7;font-size:15px;color:#18181B;font-weight:700;">₹${order.total.toLocaleString("en-IN")}</td>
      </tr>
    </table>
    <div style="background-color:#F8F8F8;border:1px solid #E4E4E7;border-radius:10px;padding:12px 14px;font-size:12px;color:#18181B;">
      <strong>Delivery Address:</strong><br/>
      ${escapeHtml(order.shippingAddress.fullName)}<br/>
      ${escapeHtml(order.shippingAddress.street)}, ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} - ${escapeHtml(order.shippingAddress.postalCode)}<br/>
      Phone: ${escapeHtml(order.shippingAddress.phone)}
    </div>
  `;
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  customerName: string;
  order: OrderDTO;
}): Promise<EmailSendResult> {
  const { order } = params;
  const safeName = escapeHtml(params.customerName || order.shippingAddress.fullName);
  const baseUrl = getStoreBaseUrl();

  const html = renderNovaEmailLayout({
    preheader: `Your COD order ${order.orderNumber} has been placed.`,
    badge: "Order Placed",
    heading: `Order Confirmed Receipt: ${escapeHtml(order.orderNumber)}`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Hi ${safeName}, thank you for shopping with NOVA Store. We have received your Cash on Delivery order.</p>
      ${renderOrderItemsHtml(order)}
    `,
    ctaLabel: "View Order Details →",
    ctaUrl: `${baseUrl}/orders/${order.id}`,
  });

  const text = `Hi ${params.customerName}, your NOVA Store COD order ${order.orderNumber} (Total ₹${order.total.toLocaleString("en-IN")}) has been placed. Track it at ${baseUrl}/orders/${order.id}.`;

  return sendTransactionalEmail({
    to: params.to,
    subject: `Order Placed: ${order.orderNumber} — NOVA Store`,
    html,
    text,
    dedupeKey: `order-placed:${order.id}:${order.orderStatus}`,
  });
}

export async function sendOrderShippedEmail(params: {
  to: string;
  customerName: string;
  order: OrderDTO;
}): Promise<EmailSendResult> {
  const { order } = params;
  const safeName = escapeHtml(params.customerName || order.shippingAddress.fullName);
  const baseUrl = getStoreBaseUrl();

  const html = renderNovaEmailLayout({
    preheader: `Your NOVA Store order ${order.orderNumber} has shipped.`,
    badge: "Shipped",
    heading: `Your Order ${escapeHtml(order.orderNumber)} Is On Its Way`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Hi ${safeName}, good news — your NOVA Store package has been dispatched and is on its way to you.</p>
      ${renderOrderItemsHtml(order)}
    `,
    ctaLabel: "Track Order →",
    ctaUrl: `${baseUrl}/orders/${order.id}`,
  });

  const text = `Hi ${params.customerName}, your NOVA Store order ${order.orderNumber} has been shipped. Amount payable on delivery: ₹${order.total.toLocaleString("en-IN")}.`;

  return sendTransactionalEmail({
    to: params.to,
    subject: `Order Shipped: ${order.orderNumber} — NOVA Store`,
    html,
    text,
    dedupeKey: `order-shipped:${order.id}`,
  });
}

export async function sendOrderDeliveredEmail(params: {
  to: string;
  customerName: string;
  order: OrderDTO;
}): Promise<EmailSendResult> {
  const { order } = params;
  const safeName = escapeHtml(params.customerName || order.shippingAddress.fullName);
  const baseUrl = getStoreBaseUrl();

  const html = renderNovaEmailLayout({
    preheader: `Order ${order.orderNumber} has been delivered.`,
    badge: "Delivered",
    heading: `Order ${escapeHtml(order.orderNumber)} Delivered`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Hi ${safeName}, your NOVA Store order has been marked delivered. We hope you enjoy your purchase!</p>
      <p style="margin:0 0 12px 0;">You can now rate and review your purchased items on NOVA Store.</p>
      ${renderOrderItemsHtml(order)}
    `,
    ctaLabel: "View Order & Review →",
    ctaUrl: `${baseUrl}/orders/${order.id}`,
  });

  const text = `Hi ${params.customerName}, your NOVA Store order ${order.orderNumber} has been delivered. View details at ${baseUrl}/orders/${order.id}.`;

  return sendTransactionalEmail({
    to: params.to,
    subject: `Order Delivered: ${order.orderNumber} — NOVA Store`,
    html,
    text,
    dedupeKey: `order-delivered:${order.id}`,
  });
}

export async function sendOrderCancelledEmail(params: {
  to: string;
  customerName: string;
  order: OrderDTO;
}): Promise<EmailSendResult> {
  const { order } = params;
  const safeName = escapeHtml(params.customerName || order.shippingAddress.fullName);
  const baseUrl = getStoreBaseUrl();

  const html = renderNovaEmailLayout({
    preheader: `Order ${order.orderNumber} has been cancelled.`,
    badge: "Cancelled",
    heading: `Order Cancelled: ${escapeHtml(order.orderNumber)}`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Hi ${safeName}, your NOVA Store order <strong>${escapeHtml(order.orderNumber)}</strong> has been cancelled.</p>
      ${
        order.statusReason
          ? `<p style="margin:0 0 12px 0;"><strong>Reason:</strong> ${escapeHtml(order.statusReason)}</p>`
          : ""
      }
      <p style="margin:0;">Since this order used Cash on Delivery (COD), no payment refund is required.</p>
    `,
    ctaLabel: "View Order History →",
    ctaUrl: `${baseUrl}/orders`,
  });

  const text = `Hi ${params.customerName}, your NOVA Store order ${order.orderNumber} has been cancelled.`;

  return sendTransactionalEmail({
    to: params.to,
    subject: `Order Cancelled: ${order.orderNumber} — NOVA Store`,
    html,
    text,
    dedupeKey: `order-cancelled:${order.id}`,
  });
}

export async function sendReturnStatusEmail(params: {
  to: string;
  customerName: string;
  order: OrderDTO;
}): Promise<EmailSendResult> {
  const { order } = params;
  const safeName = escapeHtml(params.customerName || order.shippingAddress.fullName);
  const baseUrl = getStoreBaseUrl();

  const statusText =
    order.orderStatus === "RETURNED"
      ? "Return Approved & Completed"
      : order.orderStatus === "RETURN_REJECTED"
        ? "Return Request Rejected"
        : "Return Request Received";

  const html = renderNovaEmailLayout({
    preheader: `Return status update for ${order.orderNumber}: ${statusText}.`,
    badge: "Return Update",
    heading: `${escapeHtml(statusText)}: ${escapeHtml(order.orderNumber)}`,
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Hi ${safeName}, the return status for your order <strong>${escapeHtml(order.orderNumber)}</strong> is now <strong>${escapeHtml(order.orderStatus.replaceAll("_", " "))}</strong>.</p>
      ${
        order.statusReason
          ? `<p style="margin:0 0 12px 0;"><strong>Details:</strong> ${escapeHtml(order.statusReason)}</p>`
          : ""
      }
    `,
    ctaLabel: "View Return Status →",
    ctaUrl: `${baseUrl}/orders/${order.id}`,
  });

  const text = `Hi ${params.customerName}, return status for order ${order.orderNumber} is now ${order.orderStatus}. Details: ${baseUrl}/orders/${order.id}.`;

  return sendTransactionalEmail({
    to: params.to,
    subject: `Return Update (${order.orderNumber}) — NOVA Store`,
    html,
    text,
    dedupeKey: `order-return:${order.id}:${order.orderStatus}`,
  });
}

export async function sendContactAcknowledgementEmail(params: {
  to: string;
  name: string;
  subject: string;
  inquiryId: string;
}): Promise<EmailSendResult> {
  const safeName = escapeHtml(params.name);
  const safeSubject = escapeHtml(params.subject);
  const baseUrl = getStoreBaseUrl();

  const html = renderNovaEmailLayout({
    preheader: "We received your inquiry at NOVA Store.",
    badge: "Inquiry Received",
    heading: "Thank You for Contacting NOVA Store",
    bodyHtml: `
      <p style="margin:0 0 12px 0;">Hi ${safeName}, we have received your message regarding <strong>"${safeSubject}"</strong> (Reference: ${escapeHtml(params.inquiryId.slice(-8).toUpperCase())}).</p>
      <p style="margin:0;">Our support team will review your inquiry and follow up with you shortly.</p>
    `,
    ctaLabel: "Visit NOVA Store →",
    ctaUrl: baseUrl,
  });

  const text = `Hi ${params.name}, we received your inquiry "${params.subject}" at NOVA Store. Reference: ${params.inquiryId.slice(-8).toUpperCase()}.`;

  return sendTransactionalEmail({
    to: params.to,
    subject: `We received your inquiry: ${params.subject} — NOVA Store`,
    html,
    text,
    dedupeKey: `contact-ack:${params.inquiryId}`,
  });
}
