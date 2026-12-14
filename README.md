# TALAGO

TALAGO | Explore World – Global Travel Platform

Global travel marketplace for experiences and stays. Built and operated by TALAGO
Tours & Activities (Hurghada, Egypt), starting with the Red Sea and expanding to
Türkiye and the UAE.

One Next.js app with three surfaces:

| Area            | Path        | Who                                 |
| --------------- | ----------- | ----------------------------------- |
| Storefront      | `/[locale]` | Travellers (11 launch languages)    |
| Admin           | `/admin`    | TALAGO team                         |
| Supplier portal | `/supplier` | Partner hotels & activity providers |

## Stack

- **Next.js 16** (App Router, webpack), React 19, Tailwind CSS 4
- **PostgreSQL** via Drizzle ORM; **PGlite** embedded database for local dev
- **Supabase** (Postgres + Auth + Storage) in production, deployed on **Vercel**
- **next-intl** with English fallback and DB-backed product translations
- **Payments** behind a `PaymentProvider` interface: Tap, Paymob, and a local mock
- **AI** providers (OpenAI, Anthropic, Gemini, OpenAI-compatible) with encrypted
  keys, per-provider monthly budgets and a usage ledger

## Repository layout

```
apps/web                 Next.js app (storefront, admin, supplier, API routes)
apps/web/messages        UI translations (en, de, ar, …)
packages/db              Drizzle schema, migrations, seed, PGlite/Postgres client
packages/ai              AI provider adapters, pricing and factory
packages/payments        Tap / Paymob / mock payment adapters
packages/contracts       Shared types and zod contracts
packages/i18n            Locale configuration and helpers
```

## Quick start

Requirements: Node 22+, pnpm 10+.

```bash
pnpm install
cp .env.example apps/web/.env.local   # then fill APP_SECRET / SESSION_SECRET
pnpm db:migrate                       # creates .pglite/talago and applies migrations
pnpm db:seed                          # idempotent demo data
pnpm dev                              # http://localhost:3000
```

`pnpm dev` compiles `@talago/db` to `dist` first (the web server loads it as an
external package) and then starts Next with webpack.

### Demo accounts

| Role      | Email                    | Password   |
| --------- | ------------------------ | ---------- |
| Admin     | `admin@talago.local`     | `admin`    |
| Supplier  | `supplier@talago.local`  | `supplier` |
| Traveller | `traveller@talago.local` | `customer` |

Development sessions are signed cookies. In production, Supabase Auth issues the
session and the role is always read from `profiles` in the database.

## Database

```bash
pnpm db:generate     # generate SQL from schema changes
pnpm db:migrate      # apply pending migrations
pnpm db:seed         # idempotent seed (locales, destinations, TALAGO, demo products)
pnpm db:reset        # drop local PGlite data (development only)
```

- Local: PGlite at `.pglite/talago`, no server needed.
- Production: set `DATABASE_URL` to the Supabase pooled connection string.
- **After seeding while `pnpm dev` is running, restart the dev server** — PGlite
  keeps its own in-process view of the data directory.

## What is implemented

- Storefront: home, experiences list/detail, stays list/detail, destinations,
  checkout, booking confirmation/voucher, traveller account with booking history.
- Booking engine: server-side quote and validation, idempotency keys, 15-minute
  slot holds, atomic confirm, price/policy snapshots, voucher codes,
  notification outbox, double-entry ledger.
- Payments: provider selection, encrypted credentials, signed mock webhook with
  idempotency table, Tap and Paymob adapters.
- Admin: overview, suppliers, bookings (detail, confirm, complete, cancel with
  refund flagging), products with AI translation, languages & AI providers,
  settings, analytics.
- Supplier portal: dashboard, product list, onboarding form (submits for review),
  bookings.
- AI: `runAiTask` picks the highest-priority provider under budget, decrypts the
  key, logs tokens/cost/latency, and `translateProduct` writes DB translations.

## Payments

`createBooking` snapshots the price and cancellation policy, creates the booking
and a slot hold, then calls the active provider outside the DB transaction.
Confirmed payments increment the slot, write ledger entries, and queue customer
and supplier emails.

- **Mock** (default in dev): returns success immediately; webhooks are signed with
  `SESSION_SECRET` in the `x-mock-signature` header.
- **Tap**: secret key stored encrypted from the admin settings.
- **Paymob**: requires `PAYMOB_*` environment variables.

Webhook endpoint: `POST /api/payments/webhook/[provider]`. Events are stored in
`webhook_events` with a unique `(provider, external_id)` key, so retries are safe.

## AI providers

Admin → Languages & AI → Connect a provider. Keys are encrypted with
`APP_SECRET` (AES-256-GCM) and never displayed again in full. Each provider has a
priority and monthly USD budget; `runAiTask` skips providers over budget.

Translation jobs are written to `product_translations` with `state = machine`
(or `published` when the locale has auto-publish enabled) and a `sourceHash` that
detects stale translations when the English source changes.

## Deployment (Vercel + Supabase)

1. Create a Supabase project and copy the pooled Postgres URL.
2. Set `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `APP_SECRET`, `SESSION_SECRET`,
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
   `SUPABASE_SERVICE_ROLE_KEY` in Vercel.
3. Run migrations and the seed once against production:
   `DATABASE_URL=… pnpm db:migrate && DATABASE_URL=… pnpm db:seed`
4. Deploy. The build runs `next build --webpack`.
5. Point the Tap/Paymob webhook URLs at
   `https://<domain>/api/payments/webhook/<provider>`.

## Notes

- Turbopack is not used: the development/build machine is Android arm64 and the
  webpack pipeline is stable there.
- `.env.local` and `.pglite/` are gitignored.
- Prices are stored in minor units (cents) and FX is fixed at booking time.
- Experiences and stays are kept separate in checkout to respect EU/UK Package
  Travel Regulations.

## Deploy on Render

The repository ships with a Render blueprint (`render.yaml`) and a production
entrypoint (`scripts/render-start.mjs`) that runs migrations (and optionally the
idempotent demo seed) before starting Next.js.

1. Push this repository to GitHub/GitLab.
2. In Render: **New → Blueprint**, select the repo, and apply `render.yaml`.
3. Wait for the first deploy (it creates a free Postgres instance and injects
   `DATABASE_URL`).
4. Open the service URL and set `NEXT_PUBLIC_SITE_URL` to that URL, then redeploy.
5. Sign in at `/login` with the seeded admin account and change the demo users
   before going live.

Useful environment variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Render injects it). |
| `APP_SECRET` / `SESSION_SECRET` | Generated by the blueprint; keep them stable. |
| `NEXT_PUBLIC_SITE_URL` | Public origin used for SEO, sitemap and payment return URLs. |
| `SEED_ON_START` | `true` seeds demo catalogue/coupons on boot; set to `false` after launch. |
| `RESEND_API_KEY` | Real email delivery (otherwise emails are logged). |
| `TWILIO_*` | WhatsApp/SMS delivery. |
| `CRON_SECRET` | Protects `/api/workers/notifications`; also used by the Vercel cron. |

Health check: `GET /api/health` returns `{ ok, database }`.

A `Dockerfile` is included if you prefer Render's Docker runtime instead of the
Node runtime.
