# Wangsa App CRM — Backend Architecture

Centralized Customer Relationship Management (CRM) backend for **Kopi Wangsa** (`Wangsa App`), designed directly from the system specification (`UAS_CRM_Wangsa app`) and the high-fidelity Figma prototype (`CRM - KOPI WANGSA`).

## 1. Strategic Alignment (IDIC + PIECES + Single View of Customer)

| CRM Gap Identified | Backend Solution Implemented |
| :--- | :--- |
| Anonymous & siloed POS transactions across Cashier, QR Table, and Online | **Unified Customer ID** (`WGS-XXXXXX` + `memberQrCode`) linking `APP`, `QR_TABLE`, and `POS` orders in one relational schema |
| Long queues & unclear waiting times | Self-order checkout + real-time 4-stage order tracking (`RECEIVED` -> `PREPARING` -> `READY` -> `COMPLETED`) with **Server-Sent Events (SSE)** & branch prep estimates |
| No loyalty mechanism | **Wangsa Points Ledger** (1 pt / Rp1.000, 12-month expiry), **4 Member Tiers** (`BRONZE`, `SILVER`, `GOLD`, `PLATINUM`), **Reward Catalog**, **Welcome Voucher**, and **Referral Program** (+50 pts each + milestone bonus) |
| Generic marketing without segmentation | **Automated RFM Engine** (`NEW`, `LOYAL`, `AT_RISK`, `DORMANT`), **5-Step Preference Profiling**, `"Dibuat Khusus untuk Kamu"` menu scoring, and targeted **RFM Campaigns** |
| No digital feedback / complaint channel | Post-order **CSAT/CES Reviews** + **Complaint Ticketing** (`#CS-XXXX`) with 3-step timeline and two-way `TIM WANGSA` messaging |
| Manual daily WA / book finance recaps causing discrepancies | Real-time **Analytics Overview** + **Automated Daily Finance Reconciliation Report** (JSON & CSV) across branches and payment methods |

## 2. Tech Stack

- **Runtime & Framework**: Node.js 24 + TypeScript + Express
- **ORM & Database**: Prisma ORM (`prisma/schema.prisma`) — SQLite (`file:./dev.db`) for instant local development, switchable to PostgreSQL in production via `DATABASE_URL`
- **Auth & Security (`NFR-01`)**: `bcryptjs` password hashing, JWT Bearer authentication, Role-Based Access Control (`CUSTOMER`, `STAFF`, `ADMIN`), Helmet, CORS
- **Validation**: Zod schema validation (`src/middleware/validate.ts`)
- **Real-time**: Server-Sent Events (`GET /api/v1/orders/:id/stream`)
- **API Docs**: OpenAPI 3.0 spec (`/api/openapi.json`) and interactive reference (`/api/docs`)

## 3. Six CRM Modules (IDIC Mapping)

- **MOD-01 (`Identify`)** — `auth.routes.ts`, `profile.routes.ts`: Registration, email/phone login, Unified QR Member ID, 5-step taste & lifestyle onboarding preferences.
- **MOD-02 (`Differentiate`)** — `rfm.service.ts`, `admin.routes.ts`: RFM behavioral segmentation (`NEW`, `LOYAL`, `AT_RISK`, `DORMANT`) and Wangsa Circle tiers (`BRONZE`..`PLATINUM`).
- **MOD-03 (`Interact`)** — `catalog.routes.ts`, `order.routes.ts`, `pos.routes.ts`: Multi-branch selection with Haversine distance, menu catalog & customization, QRIS/E-Wallet/Bank/Cash checkout, POS QR member lookup & transaction sync, SSE order tracking.
- **MOD-04 (`Differentiate & Customize`)** — `loyalty.service.ts`, `loyalty.routes.ts`: Points earning & redemption, reward vouchers (`WGS-HADIAH-XXXX`), referral tracking & milestones.
- **MOD-05 (`Customize`)** — `recommendation.service.ts`, `notification.routes.ts`, `admin.routes.ts`: `"Dibuat Khusus untuk Kamu"` recommendation engine, `"Pesan Favoritmu Lagi"` reorder, preference-gated notifications, segmented campaigns.
- **MOD-06 (`Interact`)** — `feedback.routes.ts`, `admin.routes.ts`: CSAT/CES reviews, complaint tickets (`#CS-XXXX`), real-time branch/channel sales KPIs, and automated daily finance reconciliation CSV/JSON.

## 4. Seeded Demo Accounts

| Role | Identifier | Password | Notes |
| :--- | :--- | :--- | :--- |
| `CUSTOMER` | `ilham.doe@gmail.com` / `081234567890` | `Password123!` | `WGS-000248`, `WANGSAILHAM`, 320 pts, `SILVER`, `LOYAL` |
| `STAFF` | `kasir.kemang@kopiwangsa.id` | `Staff123!` | POS member lookup, transaction sync, barista queue |
| `ADMIN` | `admin@kopiwangsa.id` | `Admin123!` | Full analytics, finance CSV, RFM, campaigns, complaints |

## 5. Quick Start

```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

- API Base: `http://localhost:4000/api/v1`
- Docs: `http://localhost:4000/api/docs`
- Run Tests: `npm test`
