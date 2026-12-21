# Laluna Guest Services

Guest services site for Laluna Hoi An Riverside Hotel & Spa, meant to be reached via
`www.lalunahoian.services` (typically via a QR code in-room). The homepage (`/`) lets
guests choose between service categories:

- **`/tailor`** — 5 tailor shops recommended by the hotel, grouped in 3 tiers (see
  [Shops and tiers](#shops-and-tiers)). Guests can view shop info and **Book Now** to request
  an appointment: they get a confirmation email (hotel CC'd) and the shop's staff get a Zalo
  message through the LalunaZaloChatBot queue.
- **`/combo-package`** — combo packages (Spa + Dining, Tours + Dining, Spa + Tours + Dining).
  `/combo-package/spa-dining` lets guests pick dishes and a spa treatment and send a booking
  request (confirmation email; see the note on Zalo below).

This app keeps no database of its own. The shared header (hotel branding) and the Hoi An
riverside photo at the bottom of each page live in the root layout, so they appear on every route automatically.

## Shops and tiers

The `/tailor` page ([app/tailor/page.tsx](app/tailor/page.tsx)) lists the shops by tier, in
this order ([lib/shops.ts](lib/shops.ts)). The label is what guests see:

| Tier (`tier`) | Label shown | Cards | Shops |
| --- | --- | --- | --- |
| `premium` | ✦ Our Premium Choice | Large, one per row | BeBe Tailor |
| `highlyRecommended` | ◆ Highly Recommended | Medium, one per row, a bit narrower (85% width) | Tuong Tailor, Yaly Couture Tailor |
| `goodValue` | ● Good Value | Compact, two per row; a lone card is a bit wider (65% width) and centred | Blue Ms. Tam Tam, Bao Diep Tailor |

To move a shop to another tier, change its `tier` in `lib/shops.ts`. Tier order, labels, icons
and card sizes are in `shopTiers` at the top of the same file.

## Stack

- **Next.js (App Router) + TypeScript + Tailwind**, deployed on Vercel.
- **`/api/tailor-booking`** and **`/api/combo-booking`** — Route Handlers (Vercel serverless
  functions) that validate the form, send the confirmation email and queue the staff message.
- **[Resend](https://resend.com)** — transactional email.
- **Supabase** — the LalunaZaloChatBot project's `zalo_queue` table. This app only inserts
  rows; the bot on the VPS sends them to Zalo.
- **Zod** — request validation.

## How a booking works

```
Guest presses Book Now → POST /api/tailor-booking
  1. Validate the fields (Zod)                         → 400 if invalid
  2. Check the shop is in lib/shops.ts                 → 400 "Invalid tailor shop."
  3. Check the appointment is a real, future slot      → 400 "no longer available"
  4. Email the guest (hotel CC'd) via Resend           → 502 if it fails (nothing queued)
  5. Insert a zalo_queue row (kind = tailor-<shop>)    → if it fails: logged only
  6. { success: true } → guest sees "You're all set!"

Later, on the VPS: the bot (cron, every minute) sends pending rows to every Zalo group set
for that kind in zalo_kinds.recipients, then marks the row sent.
```

The email is what decides success: if the Supabase insert fails, the guest still gets their
confirmation and the error appears in the Vercel logs (`Failed to queue … in Supabase`).

### Zalo queue rows

Each tailor shop has its own `kind`, so each can go to its own Zalo group. The kind is
`tailor-` + the shop id without `-tailor` ([lib/zaloQueue.ts](lib/zaloQueue.ts)):

| Shop id (`lib/shops.ts`) | Kind |
| --- | --- |
| `bebe-tailor` | `tailor-bebe` |
| `tuong-tailor` | `tailor-tuong` |
| `yaly-tailor` | `tailor-yaly` |
| `blue-xanh-tailor` | `tailor-blue-xanh` |
| `bao-diep-tailor` | `tailor-bao-diep` |

Every kind needs a row in the bot's `zalo_kinds` table, or Supabase rejects the insert. The
groups go in `recipients`, a list (one or more exact Zalo group names; the bot sends to each).

### Adding a tailor shop

1. Add the shop to [lib/shops.ts](lib/shops.ts). Its `id` ends in `-tailor` (e.g. `minh-tailor`);
   don't change it once the shop is live, since the kind is built from it.
2. Add its logo and cover image to [public/shops/](public/shops/) (see that folder's README).
3. In Supabase (**SQL Editor**), add its `zalo_kinds` row **before** the shop goes live:
   ```sql
   insert into public.zalo_kinds (kind, recipients, expire_minutes)
   values ('tailor-minh', array['<exact Zalo group name>'], null);
   ```
   - `kind`: `tailor-` + the shop id without `-tailor` (`minh-tailor` → `tailor-minh`).
   - `recipients`: the exact Zalo group name(s), accents, capitals and spaces included. Several
     groups: `array['Minh Tailor Staff', 'Laluna Front Desk']`. An apostrophe is written twice
     (`'Minh''s Tailor'`).
   - `expire_minutes`: `null`, so a booking is never dropped for being late.
   - `enabled` is left out, so it's `true` and messages go out straight away.

   Check it with `select kind, recipients, enabled from public.zalo_kinds order by kind;`.
   To change a shop's groups later:
   `update public.zalo_kinds set recipients = array['…'] where kind = 'tailor-minh';`
4. Add the bot's Zalo account to each of those groups.
5. Push to `master` (Vercel deploys), make a test booking and check its `zalo_queue` row turns
   `sent` (see [Checking that staff messages go out](#checking-that-staff-messages-go-out)).

The bot needs no change: every `tailor-…` kind uses the same tailor message.

### What's in a queue row

`data` on a tailor row (`comments` may be `""`; `appointmentTime` is Vietnam time):

```json
{ "shopId": "bebe-tailor", "shopName": "BeBe Tailor", "firstName": "John", "lastName": "Smith",
  "roomNumber": "203", "email": "john@example.com", "appointmentTime": "2026-11-30T10:30",
  "comments": "" }
```

The tailor form no longer asks for a phone number (removed 2026-12-15), so rows have no `phone`.
The combo booking form still has one.

The Zalo message text is built by the bot (`src/forms.js` in LalunaZaloChatBot), not here.

**Combo bookings** are queued with kind `combo-booking`, but the bot has no combo form yet and
there is no `combo-booking` row in `zalo_kinds`, so those inserts are currently rejected (the
guest's email still goes out). To turn them on: add a combo form to the bot, then the
`zalo_kinds` row.

## Appointment date & time

Both booking forms use [components/AppointmentPicker.tsx](components/AppointmentPicker.tsx): the
phone's date picker plus a grid of time slots. Only future slots are offered, and the API routes
reject anything else. All times are hotel time (`Asia/Ho_Chi_Minh`), whatever time zone the
guest's phone or the server uses. Settings in [lib/appointment.ts](lib/appointment.ts):

| Setting | Value |
| --- | --- |
| `FIRST_SLOT` / `LAST_SLOT` | `08:00` – `20:30` |
| `SLOT_MINUTES` | 30 |
| `LEAD_MINUTES` | 60 — slots sooner than this are hidden (the server doesn't enforce the lead) |
| `MAX_DAYS_AHEAD` | 60 |

The appointment is sent as `"YYYY-MM-DDTHH:mm"` (e.g. `2026-11-30T10:30`).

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
   - `HOTEL_EMAIL` — the hotel inbox CC'd on every booking email
   - `SUPABASE_URL` — the LalunaZaloChatBot project URL (`https://ciwocwshhhyzcmkgiokv.supabase.co`)
   - `SUPABASE_SECRET_KEY` — Supabase **Project Settings → API Keys → Secret key** (`sb_secret_…`).
     It bypasses Row Level Security: server-side only, never prefix it with `NEXT_PUBLIC_`, never
     commit it.
3. Run the dev server:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000. To try it on a phone, open `http://<your PC's local IP>:3000`
   on the same Wi-Fi.

Without the Resend values, bookings fail with "Could not send … email". Without the Supabase
values (or the `zalo_kinds` rows), bookings still work and the queue error is only logged.

## Editing content

- **Hotel logo**: drop the file at `public/logo.png` (displayed in the shared header via
  [components/HotelLogo.tsx](components/HotelLogo.tsx)). Until it's added, the header just
  shows the hotel name text — no broken image icon.
- **Homepage nav cards** (Tailor Services / Combo Package): [app/page.tsx](app/page.tsx).
- **Shops** (name, address, logo, cover image, description/story): [lib/shops.ts](lib/shops.ts).
  Drop images into [public/shops/](public/shops/) (see its README). A new shop also needs a
  `zalo_kinds` row (see [Adding a tailor shop](#adding-a-tailor-shop)).
- **Tailor booking form fields**: [lib/formFields.ts](lib/formFields.ts). This one file drives both
  the rendered form and the server-side validation — add, remove, reorder, or change
  required/optional there and both sides stay in sync. New fields also end up in the queue row's
  `data`; the bot's message only shows the fields it knows.
- **Appointment slots / opening hours**: [lib/appointment.ts](lib/appointment.ts).
- **Combo packages, dining menu, spa menu**: [lib/comboPackages.ts](lib/comboPackages.ts),
  [lib/diningSpaCombos.ts](lib/diningSpaCombos.ts), [lib/diningMenu.ts](lib/diningMenu.ts),
  [lib/spaMenu.ts](lib/spaMenu.ts).
- **Email templates / hotel branding**: [lib/email.ts](lib/email.ts).
- **Zalo queue row (kind names, data sent)**: [lib/zaloQueue.ts](lib/zaloQueue.ts).

## Deploying to Vercel

Pushing to `master` on GitHub deploys to production.

1. In [Vercel](https://vercel.com/new), import the repo — it auto-detects Next.js, no
   config needed.
2. Add the environment variables from `.env.example` under **Project Settings →
   Environment Variables** (`RESEND_API_KEY`, `FROM_EMAIL`, `HOTEL_EMAIL`, `SUPABASE_URL`,
   `SUPABASE_SECRET_KEY`). Changes apply to the next deploy, so redeploy after editing them.
3. Under **Project Settings → Domains**, add `www.lalunahoian.services` and follow Vercel's
   instructions to point its DNS (a `CNAME` record) at Vercel. Point the QR code at
   `https://www.lalunahoian.services/` (or `/tailor`).

For real deliverability, verify your own sending domain in Resend (Resend dashboard →
Domains) and use an address on it for `FROM_EMAIL` — the shared `onboarding@resend.dev`
sender is rate-limited and meant for testing only.

## Checking that staff messages go out

1. Make a booking on the site.
2. In Supabase (SQL Editor):
   ```sql
   select id, kind, status, attempts, last_error, created_at, sent_at
   from zalo_queue order by id desc limit 5;
   ```
   - No row → the insert failed: check the Vercel logs and the `zalo_kinds` row for that kind.
   - `pending` → waiting for the bot (or the kind has `enabled = false`).
   - `failed` → see `last_error`; the bot README explains how to resend.
   - `sent` → delivered to the Zalo group.
