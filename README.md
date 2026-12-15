# Catarina room services

Guest-services web app for **Catarina by Sandane Homes** (5 suites, Sushant Lok 3, Gurugram).
Each room has a QR code. A guest scans it and gets an app-like page for that room:

- **Home**: Wi-Fi network and password with Copy buttons, a one-tap **Call staff to my room**, quick requests
  (fresh towels, room cleaning, drinking water, pillows & blanket, something else), and a "Come back to
  Catarina" card (book the next stay on WhatsApp) plus a review link, both optional.
- **Breakfast**: the menu by section, add/remove with steppers, a delivery time (later today during
  breakfast hours, otherwise tomorrow morning), a note for the kitchen, and the total.
- **Activity**: what the guest asked for. Breakfast orders show live progress (Received → Preparing →
  Delivered); service requests only show that they were sent, never a staff status.

Staff sign in at **/staff** with a PIN keypad:

- **Board**: one live queue of open requests and orders, newest needs first, filterable by room. Each card has
  one big next-step button (On my way → Mark done, Start preparing → Mark delivered). Anything waiting too long
  turns red. It refreshes every 5 seconds and can beep and vibrate on new items. Installed on a phone's home
  screen, it also gets **push notifications** for new requests and orders, even when the app is closed.
- **Setup**: Wi-Fi (one network for all rooms, or per room), room names, pausing a room, the breakfast menu
  (add/edit/delete, one-tap "sold out" switch, prices), caretaker phone, breakfast hours, show/hide prices.
- **QR codes**: printable cards for every room.

It is deliberately **separate from the sandanehomes.com website**: own repo
([viratco/catarina](https://github.com/viratco/catarina)), own Supabase project, own Vercel project. It can
still live on your domain as a subdomain, e.g. `rooms.sandanehomes.com` (step 3).

## Stack

- Next.js 16 (App Router, server actions), Node 22, lucide icons, Fraunces + DM Sans.
- Supabase Postgres. All data access goes through Postgres functions in
  [`supabase/migrations/0001_schema.sql`](supabase/migrations/0001_schema.sql), called only from the server
  with the secret key. Row-level security is on for every table with no policies, and the publishable/anon
  key has no table or function access, so nothing is readable from a browser.
- Staff sign in with a shared PIN (`STAFF_PIN`); the session is a signed httpOnly cookie.

## Run it on your computer

```bash
nvm use 22
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

Open http://localhost:3000/room/1 (guest) and http://localhost:3000/staff (staff).

If `SUPABASE_URL` / `SUPABASE_SECRET_KEY` are empty, the app uses a **local demo database** in `.local-db/`
(the same SQL in an embedded Postgres), so you can try everything without Supabase. Delete `.local-db/` to
start over. It is never used on Vercel.

## 1. Set up Supabase

1. In the Supabase project: **SQL Editor → New query**, paste all of
   [`supabase/setup.sql`](supabase/setup.sql) and click **Run**. (It's the schema plus starting data: Rooms
   1–5, placeholder Wi-Fi, the demo breakfast menu. Safe to run again.)
2. **Project Settings → API** (or **Data API**): copy the **Project URL** (`https://xxxx.supabase.co`).
   **API Keys**: the **Secret key** (`sb_secret_…`) and, optionally, the publishable key.
3. Put them in `.env.local`, then check:

   ```bash
   npm run db:check
   ```

   It prints the rooms and menu count, and confirms the publishable key can't read anything.

The secret key bypasses row-level security: keep it only in `.env.local` and Vercel, never in git or the
browser. Later schema changes go in a new file in `supabase/migrations/`; run `npm run db:bundle` to refresh
`setup.sql`.

## 2. Deploy to Vercel

1. https://vercel.com/new → import **viratco/catarina**. Framework: Next.js (detected). Node 22 comes from
   `package.json`.
2. **Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `SUPABASE_URL` | Project URL |
   | `SUPABASE_SECRET_KEY` | Secret key |
   | `STAFF_PIN` | the PIN staff will type (6+ digits recommended) |
   | `SESSION_SECRET` | output of `openssl rand -base64 48` |
   | `NEXT_PUBLIC_APP_URL` | the final address, e.g. `https://rooms.sandanehomes.com` |
   | `VAPID_PUBLIC_KEY` | from `npx web-push generate-vapid-keys` (staff notifications) |
   | `VAPID_PRIVATE_KEY` | the private key from the same command |
   | `VAPID_SUBJECT` | `https://www.sandanehomes.com` (a contact for push services) |

   Generate the VAPID pair **once** and never change it: new keys mean every phone turns notifications on again.

3. Deploy.

## 3. Use your domain (recommended: a subdomain)

You don't need a new domain. In the **Catarina** Vercel project → **Settings → Domains**, add e.g.
`rooms.sandanehomes.com`. Vercel shows the DNS record to add (usually a `CNAME` for `rooms` pointing to
Vercel); add it where sandanehomes.com's DNS is managed. The main website is not affected.

Do this **before printing the QR codes**: printed codes point at one address for good. If you change
`NEXT_PUBLIC_APP_URL`, redeploy.

## 4. Set it up and print the QR codes

1. Open `https://<your address>/staff` and enter the PIN.
2. **Setup → Rooms & Wi-Fi**: the real network and password ("Apply to all rooms" if there's one).
   **Breakfast menu**: replace the demo items and prices. **Property**: breakfast hours, and the caretaker's
   phone if guests should see a "Phone the caretaker" button.
3. **QR codes → Print all**. Or image files: `npm run qr -- https://<your address>` writes
   `qr/room-1.png` … `qr/room-5.png`, SVGs, and `qr/print.html` (all rooms on A4).
4. On each staff phone, install the staff app and turn on notifications (below).

### Staff phones: notifications even when the app is closed

- **Android (Chrome):** open `https://<your address>/staff`, sign in, Chrome menu ⋮ → **Add to Home screen**
  (or **Install app**). Open **Catarina** from the home screen → **Turn on** → Allow. A test notification
  arrives straight away.
- **iPhone (iOS 16.4 or newer):** open the address in **Safari**, sign in, Share → **Add to Home Screen**.
  Open **Catarina** from the Home Screen (notifications only work from there on iPhone) → **Turn on** → Allow.
- Check the phone isn't silencing it: Android battery saver / "Pause app activity if unused" off for Chrome;
  iPhone Focus modes allow Catarina.
- To stop a phone getting alerts, tap **Notifications on** on its board.

## Day to day

- **Empty room?** Setup → switch off "Guests can send requests" for that room so an old photo of its QR code
  can't order. Wi-Fi still shows.
- **Item sold out?** Setup → Breakfast menu → switch it off. Guests stop seeing it straight away.
- **Change the PIN**: change `STAFF_PIN` in Vercel and redeploy. Everyone is signed out.
- Guests see only their own room's requests and orders from the last 18 hours.
- Each room can send at most 6 requests and 5 breakfast orders per 10 minutes.

## Project layout

```
supabase/migrations/0001_schema.sql   tables, RLS, functions
supabase/seed.sql                     Rooms 1–5, placeholder Wi-Fi, demo menu
supabase/setup.sql                    the two above in one file (generated: npm run db:bundle)
src/app/room/[room]/page.tsx          guest page (renders src/components/guest/*)
src/app/staff/                        board, setup, QR, PIN login (components in src/components/staff/)
src/app/actions.ts                    server actions (guest + staff)
src/lib/db.ts                         calls the Postgres functions (Supabase, or the local demo DB)
src/lib/session.ts                    staff PIN session
scripts/                              QR files, setup.sql bundle, Supabase check
```

## Hindi translation of guest notes

When a guest types a note (a "Something else" request or a breakfast note), the server asks Claude for a
simple Hindi translation, saves it, and puts it in the staff phone alert. Staff who switch the board to
हिंदी see the Hindi with the guest's original words underneath.

Set `ANTHROPIC_API_KEY` (a Claude API key from platform.claude.com) in Vercel to turn it on. Without it,
or if Claude is slow or unavailable, staff simply see the guest's original words.
