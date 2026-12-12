# AYO'S WEARS

A Nigerian fashion storefront and administrator dashboard built with TanStack Start, React, Tailwind CSS, Supabase and Nitro. Vercel hosts the application; Supabase provides Postgres, authentication and Storage. The existing navy liquid-glass design is retained. Local preview data is used only in development when Supabase is not configured; production checkout and accounts require Supabase.

## Local development and checks

```bash
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm build
```

`pnpm dev` runs the TanStack Start development server, including the `/api/*` server routes. Use `vercel dev` when you need to test Vercel's local environment and project configuration. Local values belong in the ignored `.env` file; see the environment variable table below.

## Supabase setup

### Fresh project: apply the migrations in the Dashboard

1. Create a Supabase project and wait until its database is ready.
2. In the project Dashboard, open **SQL Editor** and choose **New query**.
3. Open each file in the repository, copy its complete contents into a separate SQL Editor query, and click **Run**. Apply them in this exact order, waiting for a successful result before running the next:
   1. `supabase/migrations/20261207133000_customer_accounts.sql`
   2. `supabase/migrations/20261207140000_store_payments_and_storage.sql`
   3. `supabase/migrations/20261207143000_secure_order_and_payment_rpcs.sql`
   4. `supabase/migrations/20261210190000_administrator_management.sql`
4. If any query reports an error, stop there; do not continue with later migrations or retry a partial query blindly. Save the error and have the database state reviewed first.
5. These scripts create the tables, constraints, indexes, auth triggers, RLS policies, RPCs and the private `payment-proofs` and public `product-images` buckets. You do not need to create those buckets or policies separately. They do not seed production catalogue data. Payment proof uploads must be stored under `<customer-id>/<payment-id>/<filename>`; the storage policy checks that the payment belongs to the signed-in customer and is still awaiting proof.

The Dashboard SQL Editor does not itself record these files in the local Supabase CLI migration history. If you later switch to CLI-based migrations, reconcile migration history before running `supabase db push`; do not blindly reapply or mark migrations applied without confirming the remote schema matches.

These instructions are for a new, empty Supabase project. If you already ran any of these scripts, do not paste and re-run modified migration contents as though the database were fresh; first compare the live schema with the files and create a reviewed follow-up migration.

### Configure project access and first administrator

6. In **Project Settings → API** (the exact menu label can vary), copy the Project URL and the public `anon` key. Add them as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your local `.env` and the Vercel project's environment variables.
7. Copy the `service_role` secret key from the same API settings page into `SUPABASE_SERVICE_ROLE_KEY` in the Vercel server runtime environment only. Set `SUPABASE_URL` there to the Project URL as well. Never put the service-role key in `.env` values prefixed with `VITE_`, browser code, or source control. Do not send keys in chat.
8. In **Authentication → URL Configuration**, set the production Site URL to `https://ayos-wears.vercel.app`. Add `https://ayos-wears.vercel.app/auth/callback**` to the Redirect URLs list so the callback's validated `next` query parameter is accepted. Keep the corresponding localhost callback URL for local development; temporarily retain the current production host URLs while older emails may still be in users' inboxes. New sign-up and password-recovery links use the same-origin `/auth/callback` route and are restricted to the configured site origin. In **Authentication → Providers → Email** (menu wording may vary), choose whether new accounts require email confirmation and configure the email provider/settings needed for that choice.
9. Create or confirm the account for `praisejahayodeji@gmail.com` and complete email verification. The administrator migration grants this verified account primary administrator access automatically; do not promote accounts manually in SQL.
10. Sign in at `/admin/login`; use **Administrators** to invite or revoke other administrators, and add real categories/products, delivery fee and bank-transfer details in Settings. Checkout remains unavailable until required settings and available products exist.

The migration configures bucket privacy, allowed image/PDF types and upload size limits. No production seed data is included; add the store's real catalogue and payment details before accepting orders.

**Account deletion/retention:** orders reference Auth users with `ON DELETE CASCADE`, while payments restrict deletion of their order. As a result, deleting an Auth user who has an order with a payment record will be blocked. Decide the store's customer-data retention/erasure process before offering account deletion; do not remove the payment restriction without deciding how financial order history should be retained.

### Environment variables

The complete variable names are listed without credentials in [.env.example](.env.example). `VITE_*` values are public build-time variables and are included in browser code. Variables without the `VITE_` prefix are server-only and must be configured in Vercel's runtime environment as well as local `.env`:

| Variable | Where it is used | Required? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Browser build | Yes; public |
| `VITE_SUPABASE_ANON_KEY` | Browser build | Yes; public key, protected by Supabase RLS |
| `VITE_SITE_URL` | Browser/SSR build metadata and auth callback origin | Set to `https://ayos-wears.vercel.app` in Vercel Production; public |
| `SUPABASE_URL` | Nitro server runtime | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Nitro server runtime only | Yes; secret |
| `RESEND_API_KEY`, `RESEND_FROM` | Nitro server runtime | Optional; both for email |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ORDER_RECIPIENT`, `WHATSAPP_TEMPLATE_NAME`, `WHATSAPP_TEMPLATE_LANGUAGE` | Nitro server runtime | Optional; configure all for WhatsApp |

Set local values in an ignored `.env` file. Vercel automatically provides `VERCEL_URL` for preview deployments; preview metadata uses that hostname. Set `VITE_SITE_URL=https://ayos-wears.vercel.app` in the Vercel Production environment, and leave it unset in Preview. `SUPABASE_SERVICE_ROLE_KEY` and integration credentials must never be exposed to the browser.

The `VITE_SITE_URL` value should be an origin such as `https://shop.example.com` (a hostname without a scheme is also accepted). Local development defaults to `http://localhost:3000`; Vercel preview builds use their preview hostname. Vercel production builds use `https://ayos-wears.vercel.app` even if an outdated `VITE_SITE_URL` is present; set the Production variable to the same origin to keep project configuration aligned. Other production builds use the configured `VITE_SITE_URL` or default to `https://ayos-wears.vercel.app`.

## Manual payments and orders

Customers submit delivery details and create orders through the server-side `create-order` function. The database RPC re-reads current product prices and delivery fee; browser totals are display-only. The checkout displays configured bank details, and the confirmation page provides the order/payment references. Customers can upload JPEG, PNG, WebP or PDF proof (up to 5 MB) on their order page. Proof files are private and administrators access them through short-lived signed URLs.

An administrator must verify proof before a payment is marked paid. No online payment processing is enabled or required. Order statuses include Pending, Processing, Ready for Delivery, Shipped and Delivered; delivered orders remain in administrator history.

## Optional notifications

Email and WhatsApp delivery are optional and are reported as `sent`, `failed` or `not_configured`; no credentials or provider setup are assumed. Configure these server-only Vercel variables only if using the providers:

```text
RESEND_API_KEY=
RESEND_FROM=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ORDER_RECIPIENT=
WHATSAPP_TEMPLATE_NAME=
WHATSAPP_TEMPLATE_LANGUAGE=en
```

Resend requires an API key and a verified sender address. WhatsApp requires a Meta Cloud API token, sender phone-number ID, recipient phone number and an approved template whose body has four text placeholders in this order: customer name, customer phone, order reference and order summary. Customer order details are sent to the configured store recipient; the customer phone number is included in the message.

## Vercel deployment

`vite.config.ts` selects Nitro's Vercel preset when `NITRO_PRESET=vercel` or `VERCEL=1` is set. Configure the Vercel project to use Node.js 24 and this build command:

```bash
NITRO_PRESET=vercel pnpm build
```

Nitro writes the Vercel Build Output API files to `.vercel/output`; Vercel serves the static client assets and the Nitro Node.js 24 server function from that output. Do not configure this project as a Next.js app or use Next.js image optimization. The Vercel integration uses Supabase Storage image transformations for public product images; bundled and other image URLs remain unchanged, with crop and layout handled by the browser.

In Vercel Project Settings, add the two public `VITE_SUPABASE_*` build variables and the server-only `SUPABASE_*` runtime values. Set `VITE_SITE_URL=https://ayos-wears.vercel.app` in Production, and leave it unset in Preview so links use each preview deployment. Add the optional Resend/WhatsApp values only when those integrations are enabled. `pnpm dev` is the standard local workflow; use `vercel dev` to exercise the Vercel project/runtime configuration locally. Existing `netlify.toml` and `netlify/functions` files are retained for the legacy environment and are not the Vercel deployment path.

## Server routes

The TanStack Start API routes run through Nitro and are available at:

| Route | Purpose |
| --- | --- |
| `POST /api/create-order` | Create an order using server-verified prices |
| `POST /api/submit-payment-proof` | Submit private payment proof |
| `POST /api/payment-review` | Administrator payment review |
| `POST /api/notifications` | Send optional order notifications |

`/robots.txt` and `/sitemap.xml` are also served dynamically so their sitemap origin matches the current Vercel deployment hostname. The underlying legacy Netlify function files are retained and called by the route adapters; they are not public Netlify function URLs on Vercel.

The production deployment for commit `69e4650` completed successfully. `https://ayos-wears.vercel.app` serves the deployed homepage and `/auth/callback` (both HTTP 200), and the homepage canonical tag uses the new hostname. No migration was created for this repair. Supabase dashboard configuration and authenticated end-to-end checks still require access to the live Supabase project; see [PLAN.md](PLAN.md) for the remaining items.
