# Royal Xtasy Spa

The Royal Xtasy Spa website and its customer, booking, messaging, and staff management tools run in the same Next.js application and deployment.

## Run locally

1. Install Node.js and Python 3.10+.
2. Install the web dependencies: `npm install`.
3. Create and populate a virtual environment:
   - Windows: `python -m venv .venv` then `.venv\Scripts\python.exe -m pip install -r services/flask/requirements.txt`.
   - macOS/Linux: `python3 -m venv .venv` then `.venv/bin/python -m pip install -r services/flask/requirements.txt`.
4. Start all three services: `npm run dev`. The launcher uses `.venv` automatically; otherwise, set `PYTHON` to the Python executable.

The site runs at `http://localhost:3000`, the Express API at `http://localhost:4000`, and the Flask service at `http://localhost:5001`.

## Supabase accounts, bookings, and messaging

1. Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the project's Supabase URL and publishable/anon key. Set `SUPABASE_SERVICE_ROLE_KEY` to the project's service-role key for server-side staff invitations only; **never** prefix it with `NEXT_PUBLIC_` or expose it in browser code. Set `NEXT_PUBLIC_SITE_URL` to the public site origin.
2. Run these migrations, in order, in the Supabase SQL Editor (or through the project's migration workflow):
   - `supabase/migrations/20260601000000_reservations.sql`
   - `supabase/migrations/20260602000000_staff_and_realtime.sql`
   - `supabase/migrations/20260603000000_customer_accounts_and_messaging.sql`
3. Configure Supabase Auth email/password sign-in, email confirmation, the project Site URL, and redirect allow-list entries for the local site and the deployed `/account` callback. Customer registration at `/account` creates only `customer` profiles. The database trigger never accepts a role from customer-supplied metadata.
4. Bootstrap the spa owner from the trusted Supabase SQL Editor: first create and confirm the owner's account using `/account`, then promote that exact email:

   ```sql
   update public.profiles
   set role = 'owner'
   where lower(email) = lower('owner@example.com');
   ```

   Confirm exactly one row was updated. Only the owner can invite new `admin` and `staff` accounts from **/admin → Team access**. Invitations use the server-only service key and the Supabase Auth email provider. Owners and admins can manage bookings; staff can read bookings and use the private message threads; customers can read only their own profile, reservations, and reservation conversations. Never assign staff roles from client-side user metadata.
5. Start with `npm run dev`. Customers register/sign in at `/account`, request and cancel bookings at `/booking`, and reply in their reservation's private conversation. Staff sign in at `/admin`, where reservations update in real time; the workspace includes status management, a month calendar, customer booking history, and private two-way messaging. Message reads, sends, reservation ownership, and permissions are enforced by Supabase row-level security.

The booking form no longer redirects to WhatsApp. Booking requests, confirmations/cancellations, and customer/staff replies stay in Supabase and on the same website. The public Contact page may still offer WhatsApp as a general contact option; it is not part of booking or the private messaging system.

## Vercel deployment

Deploy this Next.js app to Vercel and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_SITE_URL` in the Vercel project's environment variables. Keep the service-role key server-only. Apply all three migrations to the same Supabase project, configure that domain in Supabase Auth's Site URL and redirect allow list, and deploy. The public site, `/account`, `/admin`, and the protected staff-invitation API run on the same Vercel domain. Realtime booking and message updates require the migrations' Supabase publication configuration.

The Express service retains only its health endpoint; it is not used for storing bookings. The optional Flask wellness service remains separate from the management system.

The homepage's optional low-volume ambience uses Mixkit's free sound-effects preview; see the linked Mixkit source and license on the page. Confirm all contact details and imagery before publishing.
