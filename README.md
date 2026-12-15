# Turf booking

Website where cricket teams see free slots at a turf and book them, and the owner manages bookings.

- `/` – teams pick a date (today + 14 days), see free slots, and book with team name and mobile. Pay at the turf.
- `/booking/<id>` – confirmation, with a button to send the booking to the owner on WhatsApp.
- `/owner` – password-protected dashboard: see bookings per day, cancel, and block slots for phone or walk-in bookings.

Double booking is prevented by a unique index in the database.

## Set up

1. Create a free project at https://supabase.com. In the SQL editor, run `supabase/schema.sql`.
2. Copy `.env.example` to `.env.local` and fill in the values (Project Settings > API in Supabase).
3. `npm install`, then `npm run dev` and open http://localhost:3000.

## Deploy

Import the repository at https://vercel.com/new and add the same environment variables.

## Tests

`npm test` runs the slot and phone-number tests.
