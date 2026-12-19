# Kashmiina

Kashmiina — Digitizing the Threads of Kashmir.

## Development
- Vite + React
- Supabase Auth and Postgres
- Cloudflare Pages deployment

## Required Cloudflare environment variables
- VITE_SUPABASE_URL
- VITE_SUPABASE_PUBLISHABLE_KEY

## Database
Run the SQL in `supabase/schema.sql` in the Supabase SQL Editor after confirming the existing `profiles` table is present.

## Current MVP scope
- Public landing page
- Google sign-in through Supabase
- Artisan / Sozankaar profiles
- Artisan assignment publishing
- Sozankaar requests
- Artisan request responses

Payments, photo storage, managed delivery and admin tools are not yet included.
