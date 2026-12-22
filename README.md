# SHIVAM BAKERY — Full-Stack E-Commerce Platform

A modern, full-stack bakery e-commerce web application built with **React.js, Tailwind CSS, Node.js, Express.js**, and **Supabase PostgreSQL** (with automatic local **SQLite** fallback via Node's built-in `node:sqlite` so it works out-of-the-box for local testing!).

## Key Features
- **Warm Bakery Storefront** — Cream, brown, orange, and golden SHIVAM BAKERY branding with search, Today's Specials, Best-Sellers, Trending, Combos, Offers, and Recently Viewed.
- **Time-Based Menu** — Auto-organized into **Morning – Breakfast** (6:00–11:30 AM), **Afternoon – Fast Food** (11:30 AM–4:30 PM), and **Evening – Snacks & Cakes** (4:30–10:30 PM).
- **4 Separate Role Portals & Dashboards** — Customer (`/dashboard`), Owner (`/owner`), Admin (`/admin`), and Delivery Personnel (`/delivery`) with bcrypt password hashing, JWT sessions, Remember Me, Forgot/Reset Password, and Email Verification.
- **Advanced Custom Cake Booking** (`/cake-booking`) — Flavour, weight, design style, eggless/regular, custom message, reference image upload, date/time slots, and live price estimation.
- **Cart, Checkout & Payments** (`/checkout`) — Coupons (`FIRST50`, `SHIVAM100`, `GOLDEN20`, `BOGO25`), loyalty point redemption, takeaway/delivery, **UPI, QR Code, Razorpay, and Cash on Delivery**, payment verification & printable digital tax receipts.
- **Delivery Management & Live Tracking** — Haversine nearest-rider auto-assignment, accept/reject with automatic reassignment, Google Maps navigation links, and 4-digit OTP delivery verification.
- **QR Code Menu** (`/qr-menu`) — Unique printable QR menu card opening the live orderable menu.
- **WhatsApp Business API & Notifications** — In-app, Email (SMTP/outbox), and WhatsApp Cloud API integration (with `wa.me` direct fallback).
- **Inventory & Analytics** — Auto stock deduction, low-stock alerts, expiry tracking, Recharts dashboards (daily, weekly, monthly, yearly, peak hours, top products, payment split), activity logs, and one-click JSON database backup export.

## Demo Login Accounts
All seeded accounts use password: **`Password@123`**

| Role | Email | Dashboard URL |
|---|---|---|
| Customer | `customer@shivambakery.in` | `/dashboard` |
| Owner | `owner@shivambakery.in` | `/owner` |
| Admin | `admin@shivambakery.in` | `/admin` |
| Delivery | `delivery@shivambakery.in` | `/delivery` |

## Quick Start (Local)
```bash
# 1. Install dependencies (if not already installed)
npm run install:all

# 2. Seed database (also runs automatically on first server start)
npm run seed

# 3. Start backend API (http://localhost:5000)
npm run dev:server

# 4. In another terminal, start React frontend (http://localhost:5173)
npm run dev:client
```

## Production Build & Single-Server Start
```bash
npm run build
npm start
```
The Express server automatically serves the built React app from `client/dist`.

## Connecting Supabase PostgreSQL & Live Integrations
1. Copy `.env.example` to `server/.env`.
2. In your **Supabase SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql) to create all tables, indexes, and RLS policies.
3. Fill in:
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (optional; sandbox simulation active when empty)
   - `GOOGLE_MAPS_API_KEY` (optional; Google Maps embeds & direction links work out-of-the-box)
   - `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN` (optional; `wa.me` links & notification logs active when empty)
   - `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` (optional; emails logged to DB outbox when empty)
4. Run `npm run seed` to populate realistic sample bakery products, categories, coupons, offers, orders, and accounts in Supabase PostgreSQL.
