# BookMyTurf

Website and Android apps where cricket teams find free turfs and book slots, and the admin manages turfs, bookings and payments.

## Pages

- `/` – first screen: Turf player or Turf owner, then login. `/book` – choose a location and a turf. Logged-out visitors get `/` first; the name, logo and slogan are set in `app/Brand.tsx`.
- `/turf/<id>` – pick a day and tap a free time. `/turf/<id>/confirm` – sign up or log in if needed, then confirm.
- `/booking/<id>` – confirmation, with a button to send the booking to the owner on WhatsApp.
- `/account` – the player's own bookings. `/account/profile` – name, help, log out. Booking needs an account.
- `/account/forgot`, `/account/reset` – a player who forgot the password asks for a link; the admin sends it on WhatsApp from the Players tab. A link works once, for 24 hours.
- `/owner/forgot` – how to get back in by changing `OWNER_PASSWORD` in Vercel, which cancels the login saved in the panel.
- `/privacy`, `/delete-account` – public pages that Google Play asks for.
- `/api/health` – setup check (yes/no answers only).
- `/owner` – admin panel (first login: ID = owner mobile number of a turf, password = `OWNER_PASSWORD`; change both in **More > My ID and password**):
  - **Bookings**: per turf and day; turn a time ON or OFF for that day, close the whole day, save phone bookings, cancel.
  - **My turfs**: add, edit, hide or delete turfs; opening hours, slot length, price, and per-slot price or closed slots.
  - **Players**: search, edit, send a new password link, delete.
  - **More > Help contact**: contact details shown on the public pages.
  - **More > How players pay**: at the turf, online, or both; Razorpay keys.

Double booking is prevented by a unique index in the database. An online booking holds its slot for 15 minutes while the team pays.

## Set up

1. Create a free project at https://supabase.com. In the SQL editor, run `supabase/schema.sql` (safe to run again after updates).
2. Copy `.env.example` to `.env.local` and fill in the values (Project Settings > API in Supabase).
3. `npm install`, then `npm run dev` and open http://localhost:3000.

## Run everything on one computer

See [local/README.md](local/README.md): app, PostgreSQL and a table editor with one Docker command.

## Deploy

Import the repository at https://vercel.com/new and add the same environment variables.
`vercel.json` runs the server in Mumbai (`bom1`), next to the Supabase database. If your database is in another region, change it there.

## Online payment (Razorpay)

1. In Razorpay, copy the Key ID and Key secret (Account & Settings > API Keys). Test keys (`rzp_test_…`) take no real money.
2. In the admin panel, open **More > How players pay**, paste them, pick "Player chooses" or "Online only", and save.
3. In Razorpay > Webhooks, add the webhook URL shown on the Payments page with the event `order.paid` and a secret; paste the same secret in the Payments page.

If keys are missing, teams only see "Pay at the turf".

## Android apps

`mobile/` builds two apps that open the website: **BookMyTurf** (customers, opens `/book`) and **BookMyTurf Admin** (opens `/owner`).
The GitHub workflow "Android apps" builds both APKs and puts them on the `apps` release of this repository.

- Set the repository variable `APP_URL` (Settings > Secrets and variables > Actions > Variables) to the website address, then run the workflow, so the apps open it directly. Without it, the apps ask for the address on first open.
- The APKs are signed with `mobile/turf-apps.keystore` (password `turfapps`). It is only for installing directly. Never use it for the Play Store.
- For the Play Store, the workflow also makes an unsigned AAB. Sign it with the private upload key: `jarsigner -keystore <key.jks> bookmyturf-playstore-unsigned.aab <alias>`. The build number goes up with every run.

## Tests

`npm test` runs the slot, price, phone-number and payment-signature and password tests.
