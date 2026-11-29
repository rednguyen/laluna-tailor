# Laluna Guest Services

Guest services site for Laluna Hoi An Riverside Hotel & Spa, meant to be reached via
`www.lalunahoian.services` (typically via a QR code in-room). The homepage (`/`) lets
guests choose between service categories:

- **`/tailor`** — 4 partner tailor shops; guests can view shop info and **Book Now** to
  request an appointment. The guest gets a confirmation email (hotel CC'd) and a staff Zalo
  notification is queued in Supabase. This app keeps no database of its own.
- **`/combo-package`** — dining, spa, and tour packages. Currently a placeholder page;
  build this out the same way `/tailor` was built once that content is ready.

Shared header/footer (hotel branding, contact info) live in the root layout, so they
appear on every route automatically.

## Stack

- **Next.js (App Router) + TypeScript + Tailwind** — single page app, deployed as a static
  frontend + serverless API route.
- **`/api/tailor-booking`** and **`/api/combo-booking`** — Next.js Route Handlers (run as
  Vercel serverless functions) that validate the form, send the confirmation email, and queue
  the staff notification.
- **[Resend](https://resend.com)** — transactional email delivery.
- **Supabase queue (LalunaZaloChatBot)** — each tailor / combo booking inserts a row into the
  `zalo_queue` table of the LalunaZaloChatBot Supabase project, form answers in `data`. Each
  tailor shop has its own `kind`, `tailor-<shop id without "-tailor">` (e.g. shop id
  `bebe-tailor` → `tailor-bebe`), so each shop
  can go to its own Zalo group; combo bookings use `combo-booking`. Adding a shop to
  `lib/shops.ts` needs a matching `zalo_kinds` row, or its bookings can't be queued. The bot on the VPS sends it to the Zalo group set for
  that kind in `zalo_kinds`. Best-effort: if the insert fails, the guest's email still goes out.
- **Zod** — request validation.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the env template and fill in real values:
   ```bash
   cp .env.example .env.local
   ```
   - `RESEND_API_KEY` — from https://resend.com/api-keys
   - `FROM_EMAIL` — an address on a domain verified in Resend (use `onboarding@resend.dev`
     to test before your domain is verified)
   - `HOTEL_EMAIL` — the hotel inbox that should be CC'd on every booking email
   - `SUPABASE_URL` — the LalunaZaloChatBot project URL (`https://ciwocwshhhyzcmkgiokv.supabase.co`)
   - `SUPABASE_SECRET_KEY` — Supabase **Project Settings → API Keys → Secret key** (`sb_secret_…`).
     Server-side only; never prefix it with `NEXT_PUBLIC_`.
3. Run the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.

## Editing content

- **Hotel logo**: drop the file at `public/logo.png` (displayed in the shared header via
  [components/HotelLogo.tsx](components/HotelLogo.tsx)). Until it's added, the header just
  shows the hotel name text — no broken image icon.
- **Homepage nav cards** (Tailor Services / Combo Package): [app/page.tsx](app/page.tsx).
- **Shops** (name, address, logo, description/story): [lib/shops.ts](lib/shops.ts).
  Drop logo images into [public/shops/](public/shops/) matching the filenames referenced
  there. If a logo is missing, the card falls back to a circle with the shop's initials.
- **Tailor booking form fields**: [lib/formFields.ts](lib/formFields.ts). This one file drives both
  the rendered form and the server-side validation — add, remove, reorder, or change
  required/optional there and both sides stay in sync.
- **Email template / hotel branding**: [lib/email.ts](lib/email.ts).
- **Zalo queue row (kind names, data sent)**: [lib/zaloQueue.ts](lib/zaloQueue.ts). The message
  text itself is built by the LalunaZaloChatBot bot.
## Deploying to Vercel

1. Push this repo to GitHub (or GitLab/Bitbucket).
2. In [Vercel](https://vercel.com/new), import the repo — it auto-detects Next.js, no
   config needed.
3. Add the environment variables from `.env.example` under **Project Settings →
   Environment Variables** (`RESEND_API_KEY`, `FROM_EMAIL`, `HOTEL_EMAIL`, `SUPABASE_URL`,
   `SUPABASE_SECRET_KEY`).
4. Deploy. Under **Project Settings → Domains**, add `www.lalunahoian.services` and
   follow Vercel's instructions to point its DNS (a `CNAME` record) at Vercel. Point
   your QR code at `https://www.lalunahoian.services/tailor` once that's live (or the
   `*.vercel.app` URL in the meantime).

For real deliverability, verify your own sending domain in Resend (Resend dashboard →
Domains) and use an address on it for `FROM_EMAIL` — the shared `onboarding@resend.dev`
sender is rate-limited and meant for testing only.
