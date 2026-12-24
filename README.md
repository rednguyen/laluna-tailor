# Laluna Guest Services

Guest services site for Laluna Hoi An Riverside Hotel & Spa, meant to be reached via
`www.lalunahoian.services` (typically via a QR code in-room). The homepage (`/`) lets
guests choose between service categories:

- **`/tailor`** — 5 tailor shops recommended by the hotel, grouped in 3 tiers (see
  [Shops and tiers](#shops-and-tiers)). Guests can view shop info and **Book Now** to request
  an appointment: they get a confirmation email (hotel CC'd) and the shop's staff get a Zalo
  message through the LalunaZaloChatBot queue. At the top of the page, the
  [Design Studio](#design-studio) lets guests design a suit, shirt, dress or áo dài and send it
  to one or more shops as a reference (no appointment).
- **`/combo-package`** — combo packages (Spa + Dining, Tours + Dining, Spa + Tours + Dining).
  `/combo-package/spa-dining` lets guests pick dishes and a spa treatment and send a booking
  request (confirmation email; see the note on Zalo below).

This app keeps no database of its own. The shared header (hotel branding) and the Hoi An
riverside photo at the bottom of each page live in the root layout, so they appear on every route automatically.

## Design Studio

The top of `/tailor` is the **Design Studio** ([components/DesignStudio.tsx](components/DesignStudio.tsx)).
Guests pick a garment (Suit, Shirt, Dress, Áo Dài: the tab order is the order in the catalog), a
style and a colour, see it as a photo, then **Send this design to a tailor**: a form
([components/DesignRequestModal.tsx](components/DesignRequestModal.tsx)) where they tick **one or
more shops** and give their name, room, email and comments. **No appointment**: the design is a
reference for the shops to look at; the guest books a fitting separately with **Book Now**.
**Save image** opens the PNG.

- **Catalog** (garments, styles, colours, and each style's AI prompt):
  [data/design-catalog.json](data/design-catalog.json). Don't rename an `id` once it's live (emailed
  image links use them); change the `name` instead.
  - `defaultColor`: the colour a garment opens on (navy suit, white shirt, red dress, red áo dài).
  - Swatches are **sorted automatically** in [lib/designStudio.ts](lib/designStudio.ts) (whites and
    greys light to dark, then around the colour wheel), so the order in the JSON doesn't matter.
  - `standalone: true` on a style means its name already says what it is ("Evening Gown"), so the
    label doesn't add the garment ("Red Evening Gown", not "Red Evening Gown Dress").
- **Photos**: AI-generated **once per style** (Gemini, white fabric on a green screen), then tinted to
  every colour by [scripts/design-images.mjs](scripts/design-images.mjs). The site never calls Gemini.
  - Untouched originals: [design-assets/](design-assets/) (keep them: re-tinting needs no API).
  - Tinted pictures: `public/designs/<garment>/<style>/<color>.jpg`; which styles have photos is listed
    in `data/design-photos.json` (written by the script).
  - A style without photos falls back to a simple drawing ([lib/garmentSvg.ts](lib/garmentSvg.ts)).
  - **Black parts never take the colour** (tinting multiplies, and black × anything = black). That's on
    purpose for the suits' black shirt and tie, but it means anything else the AI draws black (buttons,
    tags, the tuxedo's satin lapels) stays black on every colour: regenerate with a prompt that says so.
  - The shared prompt rules (camera, lighting, green screen, "no labels or tags") and each garment's
    fabric and sheen are at the top of the script (`buildPrompt`, `FABRIC`).
  - The page preloads every colour of the current style, so switching colours doesn't blink; the
    photos are served as-is (no Next.js resizing) so the preloaded files are the ones shown.
  - Under the picture: "Illustration only: your tailor will show you real fabrics." Keep it: the
    colours are close, not exact, and the shop works from real fabric.
- **"See it worn"**: each style also has one photo of a model wearing it, in one colour (the style's
  `worn` entry in the catalog: colour, model, outfit). The preview's **Your colour / See it worn**
  toggle switches between them. Files: `design-assets/worn/` (originals) and
  `public/designs/<garment>/<style>/worn.jpg`.
  - **Every colour, without Gemini**: each worn photo is also recoloured into the garment's other
    colours (`worn-<color>.jpg` beside it, about 35 KB each), so "See it worn" follows the colour
    picker. Which ones exist is listed under `wornColors` in `data/design-photos.json`; a colour
    without one shows `worn.jpg` with "Worn photo shown in …".
  - How: a free clothing-segmentation model that runs on your PC (no API, no cost) finds the
    garment; the outline is trimmed to the garment's own colour (so a suit's shirt and tie or an áo
    dài's white trousers stay as they are) and kept off skin and hair. That mask is saved in
    `design-assets/worn-masks/` (white = garment, committed). Recolouring then repaints only the
    masked pixels, keeping the photo's light, shade and weave.
  - **The tuxedo** is recoloured from a black photo, the hardest case: its black satin lapels,
    collar and bow tie are kept black, as in the "Your colour" picture (`WORN_KEEP` with the
    lapel outline `TUXEDO_LAPELS`, in that photo's pixels), and the
    lightest colours (ivory, cream) look a little flatter than the rest. A style can be kept to
    its one photo by listing it in `NO_WORN_COLOURS` in the script.
  - Not perfect: the rest of the outfit keeps its original colours (shoes, trousers under a shirt),
    very dark colours look a little flat, and where cloth and skin are the same colour (the blush wrap
    dress's V-neck) the edge follows the model's outline, which is slightly wavy close up.
- **Images for emails / Zalo**: `/api/design-image?garment=…&style=…&color=…` returns a 600 × 800 PNG
  (photo + name + colour), cached by Vercel's CDN. Nothing is stored per guest.
- **Where the design goes** (`POST /api/design-request`, [app/api/design-request/route.ts](app/api/design-request/route.ts)),
  for each ticked shop:
  - **One confirmation email per shop** to the guest (hotel CC'd), with the picture (and the "See
    it worn" photo beside it, labelled "Your colour" / "Worn", when there's one in that colour) and
    a link back to `/tailor`. They go out in a single Resend batch: all of them or none (then the guest sees an
    error and nothing is queued).
  - **One `zalo_queue` row per shop**, with that shop's usual kind (`tailor-bebe`, …), so it goes to
    the same Zalo group as its bookings: **no extra `zalo_kinds` rows**. `data` has
    `"type": "design"`, `designLabel`, `designImageUrl` and (when the style has a worn photo in that
    colour) `designWornImageUrl`, and no `appointmentTime`. Each shop is
    queued separately, so one failing (logged only) doesn't stop the others.
  - The bot sends the shop's group a `👗 Thiết kế tham khảo` message (name, room, **email**, design,
    comments: the email is shown so the shop can reply; booking messages hide it), then two photos:
    the "Your colour" PNG from `designImageUrl` and the "See it worn" photo from
    `designWornImageUrl` (left out if the style has no worn photo in that colour). A picture it can't
    download goes in the message as a link. The links only work from the live site, so a design
    sent from `localhost` gets links, not pictures.

### Adding or changing styles and colours

Needs `GEMINI_API_KEY` in `.env.local` (from https://aistudio.google.com, on a project with billing:
image output isn't on the free tier). **Only on your PC**: the site never uses it, so don't add it to
Vercel. Optional `GEMINI_IMAGE_MODEL` (default `gemini-3.1-flash-image`).

**Cost**: about **$0.10 per generated image** (2K). A new style = 2 images (mannequin + worn) ≈ $0.20;
a new colour = $0 (tinting only, mannequin and worn). Building everything (Dec 2026) took 50 images, about $4.50, including
retries. Check charges at https://console.cloud.google.com/billing → Reports (a few hours' delay).

| To… | Do this |
| --- | --- |
| Add a **colour** | Add it to the garment's `colors` in `data/design-catalog.json`, then `npm run design-images -- tint` (free, no API). |
| Add a **style** | Add it to the garment's `styles` with a `prompt` (mannequin) and a `worn` entry (`color`, `model`, `outfit`), then `npm run design-images -- generate` and `npm run design-images -- worn` (each only makes the missing ones). |
| Redo a **worn** photo | Edit the style's `worn` entry if needed, then `npm run design-images -- worn dress/wrap` (no argument: only the missing ones). Then remake its other colours (next row). |
| Make a worn photo's **other colours** | Once: `npm install --no-save @huggingface/transformers@3` (the segmentation model's library, about 100 MB, not a project dependency; it downloads the model the first time). Then `npm run design-images -- worn-masks dress/wrap` (no argument: only styles without a mask) and `npm run design-images -- worn-tint` (every style, free, about 2 minutes). Look at the results: if the mask missed part of the garment or caught something else, the tuning is in `WORN_PARTS` / `WORN_STYLE_PARTS` / `WORN_KEEP` at the top of the worn-colours section of the script. A new colour in the catalog only needs `worn-tint`. |
| Redo a photo you don't like | Edit its `prompt` if needed, then `npm run design-images -- generate suit/tuxedo` (any `garment/style`). |

Look at the new pictures in `public/designs/` before committing; AI results vary, so regenerate any
that look off.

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
- **`/api/design-request`** — the Design Studio's "Send this design" form: one email and one queue
  row per chosen shop (see [Design Studio](#design-studio)).
- **`/api/design-image`** — draws a design's PNG from its ids, for emails and Zalo.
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
   on the same Wi-Fi (not a guest network). That IP must be listed in `allowedDevOrigins` in
   [next.config.ts](next.config.ts) (currently `192.168.1.67`), or Next.js blocks the page's scripts
   from the phone and buttons don't work. Find the IP with `ipconfig` → IPv4 Address. If the phone
   can't connect at all, set your PC's Wi-Fi network to **Private** in Windows settings.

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
- **Design Studio** (garments, styles, colours, photos): [data/design-catalog.json](data/design-catalog.json)
  and `npm run design-images` (see [Design Studio](#design-studio)).
- **Tailor booking form fields**: [lib/formFields.ts](lib/formFields.ts). This one file drives both
  the rendered form and the server-side validation — add, remove, reorder, or change
  required/optional there and both sides stay in sync. New fields also end up in the queue row's
  `data`; the bot's message only shows the fields it knows. The Design Studio's design form
  (`designRequestFormFields`, same file) reuses these fields minus the appointment, so a field
  added here appears there too; its validation is `designRequestSchema`, kept in sync by hand.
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
