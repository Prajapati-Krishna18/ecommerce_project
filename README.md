# NOVA Store

**NOVA Store** is a full-stack e-commerce web application built with **Next.js 16 App Router**, **TypeScript**, **Tailwind CSS**, **MongoDB**, **Mongoose**, **Auth.js**, **Zustand**, and **Nodemailer**. It features a consistent light-theme storefront, Cash on Delivery (COD) checkout, inventory tracking, verified purchase reviews, admin product/order/review/inquiry/analytics management, transactional emails, and an in-app customer notification center.

## Technology Stack

- **Framework**: Next.js 16 (App Router, Turbopack, Cache Components)
- **Language**: TypeScript 5
- **UI & Styling**: React 19, Tailwind CSS v4
- **Database**: MongoDB with Mongoose 9 (`globalThis.mongooseCache` singleton pooling)
- **Authentication**: Auth.js (`next-auth` v5 beta) with Credentials (`bcryptjs`) & Google OAuth + JWT sessions
- **Client State**: Zustand 5 with `persist` middleware (Cart, Wishlist, Notification unread counter)
- **Email**: Nodemailer (SMTP)

## Key Features

- **Storefront**: Light-theme homepage with live featured products, multi-filter `/products` catalog search/sort/pagination, category & subcategory routes (`/categories/[...slug]`), product detail views (`/products/[id]`) with gallery and specs, plus `/about`, `/contact`, and `/terms`.
- **Cart & Wishlist**: Zustand persisted guest cart/wishlist with automatic MongoDB merge on sign-in, logout/account-switch isolation, stock bounds, and server-revalidated totals.
- **COD Checkout & Orders**: Validated Cash on Delivery checkout (`/checkout`), server-calculated totals, MongoDB transaction + compensating-atomic stock updates, duplicate submission `idempotencyKey`, order history (`/orders`), order detail tracking (`/orders/[id]`), cancellation with stock restoration, and return requests.
- **Verified Product Reviews**: Delivered-order purchase eligibility checks, duplicate prevention, star rating distribution, `/account/reviews`, and `/admin/reviews` moderation (`HIDE`, `RESTORE`, `DELETE`).
- **Contact & Notifications**: Public `/contact` inquiry form persisted to MongoDB, `/admin/contact` inquiry desk, Nodemailer HTML templates, and `/notifications` inbox with navbar unread badge.
- **Admin Portal**: Role-protected `/admin` dashboard featuring Products CRUD + image manager (`/admin/products`), Order fulfillment + status updates (`/admin/orders`), Revenue & ledger analytics (`/admin/reports`), Review moderation (`/admin/reviews`), and Contact inquiries (`/admin/contact`).

## Folder Structure

```text
src/
├── actions/            # Server actions (Auth.js login & logout)
├── app/
│   ├── (account)/      # Protected customer routes: /account, /orders, /checkout, /wishlist, /notifications
│   ├── (auth)/         # /login, /register
│   ├── (store)/        # Public storefront: /, /products, /categories, /cart, /contact, /about, /terms
│   ├── admin/          # Protected admin portal: /admin, /admin/products, /admin/orders, /admin/reports, /admin/reviews, /admin/contact
│   └── api/            # Route handlers (auth, cart, wishlist, products, categories, orders, reviews, contact, notifications, account, admin)
├── components/         # Reusable storefront & admin UI components
├── lib/                # DB connection, services, validation, pricing, rate-limit, Zustand stores
├── models/             # Mongoose schemas (User, Product, Cart, Order, Review, ContactMessage, Notification, RevenueEntry)
├── auth.ts             # Auth.js configuration with Credentials & Google providers
├── auth.config.ts      # Edge-compatible session/cookie & JWT callbacks
└── proxy.ts            # Next.js 16 route protection middleware
```

## Installation

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

## Environment Variables

Keep all credentials server-side in `.env.local` (never commit `.env.local`; only `NEXT_PUBLIC_APP_URL` is public):

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB or MongoDB Atlas connection string |
| `AUTH_SECRET` | Yes | Cryptographic secret used by Auth.js (`npx auth secret`) |
| `AUTH_URL` | Recommended | Base URL of your app (`http://localhost:3000` locally or production URL) |
| `NEXT_PUBLIC_APP_URL` | Optional | Public origin used for SEO `metadataBase`, sitemap, and `robots.txt` |
| `AUTH_GOOGLE_ID` | Optional | Google OAuth Client ID (required if enabling Google sign-in) |
| `AUTH_GOOGLE_SECRET` | Optional | Google OAuth Client Secret (required if enabling Google sign-in) |
| `SMTP_HOST` | Optional | SMTP server hostname for transactional emails |
| `SMTP_PORT` | Optional | SMTP port (`587` or `465`) |
| `SMTP_USER` | Optional | SMTP account username |
| `SMTP_PASSWORD` | Optional | SMTP account password or app password |
| `EMAIL_FROM` | Optional | Sender header (e.g., `"NOVA Store <no-reply@yourdomain.com>"`) |

> Note: When `SMTP_*` credentials are not set, NOVA Store skips outbound SMTP delivery safely without failing registration, COD orders, or contact inquiries.

## MongoDB & Demo Data Setup

1. Ensure `MONGODB_URI` points to a reachable MongoDB / MongoDB Atlas cluster with your IP whitelisted in Atlas Network Access.
2. Seed sample products idempotently (keyed by product `slug`; preserves existing review ratings, review counts, active stock, users, orders, and inquiries):

   ```bash
   npm run seed
   ```

## Administrator Setup

Public registration always assigns `role: "USER"`. Configure an initial administrator using either method:

### Option A: Setup Script via Environment Variables (`npm run create-admin`)

Provide `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `ADMIN_NAME` in `.env.local` or inline in your shell (never hardcode passwords into source files):

```bash
# PowerShell example
$env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="StrongPassword123"; npm run create-admin
```

### Option B: Manual Role Promotion in MongoDB

1. Register an account through `/register`.
2. Update that user's document in MongoDB `users` collection to set `role: "ADMIN"`.
3. Sign out and sign back in so the updated JWT session reflects `"ADMIN"`, then visit `/admin`.

## Development & Verification Commands

- **Development server**: `npm run dev`
- **TypeScript check**: `npx tsc --noEmit`
- **ESLint**: `npm run lint`
- **Production build**: `npm run build`
- **Start production server**: `npm run start`

## Screenshots

See [screenshots/README.md](./screenshots/README.md) for the screenshot checklist across storefront and admin routes.

## Vercel Deployment Guide

1. **Push to GitHub**: Commit your changes (confirm `.gitignore` ignores `.env*` while keeping `.env.example`) and push to your GitHub repository.
2. **Import into Vercel**: Create a new Vercel project from the GitHub repository (framework preset: Next.js, build command: `npm run build`).
3. **Configure Environment Variables**: In Vercel Project Settings -> Environment Variables, set `MONGODB_URI`, `AUTH_SECRET`, `AUTH_URL` (your Vercel URL), `NEXT_PUBLIC_APP_URL` (your Vercel URL), and optional `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` / `SMTP_*` / `EMAIL_FROM`.
4. **Configure MongoDB Atlas Network Access**: Allow Vercel serverless egress in MongoDB Atlas Network Access (`0.0.0.0/0` or Atlas IP integration with strong DB credentials).
5. **Configure Google OAuth Redirects (if enabled)**: In Google Cloud Console, add `https://<your-domain>/api/auth/callback/google` to Authorized Redirect URIs.
6. **Configure SMTP Settings (if enabled)**: Add valid provider SMTP host, port, username, password, and verified `EMAIL_FROM` address.
7. **Deploy**: Trigger the production deployment on Vercel.
8. **Verify Deployment**: Visit `/`, `/products`, `/robots.txt`, and `/sitemap.xml`, and verify unauthenticated `/admin` and `/account` redirect to `/login`.
9. **Test Live Customer & Admin Workflows**: Test registration, sign-in, cart/wishlist sync, COD checkout, order tracking, review submission, contact form, notifications, and admin management on the live deployment URL.
