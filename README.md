# TCQ Pinboard

The Curiosity Quotient's board of upcoming events in Chennai, at **https://pinboard.tcqindia.com**.
A separate site from tcqindia.com (repo `balahero03/TCQ`).

- **Visitors** see upcoming events pinned on a cork board and filter them by
  day (today, tomorrow, this week, this weekend, this month). Events come down on
  their own after their last day (midnight, India time).
- **Pinners** (`organisers` in the code and database) sign up with a name or organisation, email, phone number and password. Once an admin
  approves them they can log in, pin events (poster, title, date or dates, area,
  booking link or RSVP details, and who they are), edit or delete their own, and see views and booking clicks.
- **The admin** approves, rejects, suspends and reactivates pinners, marks TCQ's own
  accounts, sends password resets, and takes down, restores, edits or deletes any poster.
  Both lists export to CSV.

Vite + React on Vercel, with Supabase for logins, the database and poster storage.

## Setting up Supabase (once)

1. Create a free project at [supabase.com](https://supabase.com) (region: Mumbai).
2. **SQL Editor → New query**: paste all of [`supabase/schema.sql`](supabase/schema.sql) and run it.
   It creates the tables, the security rules and the `posters` storage bucket. Safe to re-run.
   A database from before phone numbers needs
   [`upgrade-2026-12.sql`](supabase/upgrade-2026-12.sql) first, and one from before multi-day events needs
   [`upgrade-2027-01.sql`](supabase/upgrade-2027-01.sql).
3. **Authentication → URL Configuration**: set *Site URL* to `https://pinboard.tcqindia.com`
   and add `https://pinboard.tcqindia.com/**` and `http://localhost:5173/**` to *Redirect URLs*.
4. **Authentication → Sign In / Providers → Email**: keep it on. "Confirm email" can stay on
   (pinners confirm their address before TCQ approves them) or be turned off.
5. Supabase's built-in email sender only sends a few emails an hour. Before launch, set up
   your own under **Authentication → Emails → SMTP** (for example with Resend or Brevo),
   or confirmation and reset emails will be delayed.
6. In Vercel (project `tcq-pinboard` → Settings → Environment Variables) add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API**, then redeploy.
7. **Make yourself admin**: sign up on the site with the admin email, then run
   [`supabase/make-admin.sql`](supabase/make-admin.sql) in the SQL editor (edit the email first).
8. Optional: for a Telegram message whenever someone signs up, add the two secrets and run
   [`supabase/telegram-alerts.sql`](supabase/telegram-alerts.sql) (the steps are at the top of the file).

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

Without Supabase keys, `npm run dev` uses an in-browser stand-in (`src/lib/api-mock.js`)
with sample events and these logins (password `test1234` for all):
`admin@tcq.test` (admin), `organiser@test.com` (approved), `pending@test.com`,
`suspended@test.com`. Reset it with `localStorage.removeItem('pinboard-mock')`.
Production builds never include the stand-in. To use a real project locally, copy
`.env.example` to `.env.local` and fill it in.

## Where things are

| | |
|---|---|
| `supabase/schema.sql` | Tables, row-level security, triggers, storage bucket: who may do what |
| `src/lib/api.js` | The one door to data (Supabase, or the local stand-in) |
| `src/pages/Board.jsx` | The public board, filters and event pop-up |
| `src/pages/Auth.jsx` | Sign up, log in, forgot and reset password |
| `src/pages/Organiser.jsx` | A pinner's events, account and password |
| `src/pages/EventForm.jsx` | Add or edit an event (poster resized in the browser) |
| `src/pages/Admin.jsx` | Posters and Pinners tabs |
| `api/telegram.js` | The Telegram bot's intro when someone presses Start |
| `src/constants.js` | Areas, takedown reasons |

## Brand

Colours, the Outfit and Newsreader fonts, `.dot-line` and `.outline-btn` match the main
site's `src/index.css`. The logo files in `src/assets/brand/` are copied from the main repo;
don't recolour them. The cats are the line drawing from the main site's intro (`src/cats.js`).
