# AYO'S WEARS — Project Status

## Implemented in the existing application

- Preserved the navy liquid-glass design system, responsive customer shell, catalogue, product details, cart, wishlist and device-local preview mode.
- Added Supabase customer registration, login, reset-password flow, profile management, logout and protected customer routes.
- Connected the storefront to live categories, products, announcements and store settings when Supabase is configured. Production does not silently substitute fixture catalogue data.
- Added customer-owned order history and detail/tracking views, with Row Level Security enforcing access to customer data.
- Added server-side order creation; current database prices and delivery fee determine the persisted totals.
- Added manual bank-transfer references and private proof uploads, administrator verification/rejection, signed proof viewing and payment/order status updates.
- Added administrator authentication/role checks, protected admin pages, live sales/order/customer data, catalogue/category operations, product availability/image upload, order status management and store settings.
- Fixed an administrator session race: the shared customer store previously signed out authenticated users whose role was not `customer`, which also signed administrators out during dashboard navigation. Administrator sessions are now retained, revalidated with Supabase Auth and profile roles, and observed for auth-state changes.
- Added a session-preserving Storefront Preview for the live customer homepage, catalogue and product details; admin product/category saves refresh the current preview and other open tabs.
- Replaced prompt-only product/category controls with editors for full product details, category assignment, availability/featured flags, category edits, confirmations, image previews, multiple product images and Supabase Storage uploads. Existing image objects are retained when a product/category/image is removed or replaced.
- Added a same-origin authentication callback for email verification and password recovery. Auth emails use the configured canonical origin; Vercel production builds default to `https://ayos-wears.vercel.app`, local development defaults to localhost, and preview builds use their preview hostname.
- Kept dashboard metrics based on live `orders` and `profiles` records; the administrator sign-out race was the identified cause of the authorization-sensitive failures. Query failures now include diagnostic details in browser/server logs.
- Added secure administrator invitations and revocation, with verified-email activation, protected primary administrator access, database role controls and server-side authorization.
- Added optional Resend and WhatsApp Cloud API order notifications. Provider status is reported honestly; credentials remain server-side.
- Added ordered Supabase migrations, Storage policies, Nitro/Vercel build configuration, `.env.example` and deployment documentation.
- Migrated responsive image URLs away from Netlify's image CDN, using Supabase Storage transformations for stored product images and original URLs for other assets. Updated SEO origins, and made robots.txt/sitemap.xml request-aware for deployment previews.
- Audited the migration sequence: the final migration now includes explicit grants, profile column-level updates, common query/FK indexes, and payment-specific proof upload paths. Instructions for applying a fresh schema from the Dashboard are in README.md.
- Verified the strict TypeScript check, the Vercel production build, and production route smoke tests. Commits `cacf6ae` and `69e4650` were pushed to `main`; Vercel reported success and `https://ayos-wears.vercel.app` serves the deployed build with the correct canonical origin.

## Still required for complete production verification

1. Compare all four migrations with the live Supabase schema and migration history; apply only migrations confirmed missing. No migration was created for these application changes.
2. Confirm `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the relevant Vercel environments. Set Vercel Production `VITE_SITE_URL=https://ayos-wears.vercel.app` to keep deployment settings aligned. Create or verify `praisejahayodeji@gmail.com`; the administrator migration grants primary access only after email verification.
3. Configure Auth site/redirect URLs, email confirmation policy, real categories/products, delivery fee and bank-transfer account details.
4. If desired, configure Resend and/or WhatsApp Cloud API credentials; WhatsApp also needs a valid recipient and approved four-placeholder template. These providers were not connected or tested.
5. Complete authenticated end-to-end testing against configured services, including customer/admin authorization, payment-proof storage, provider delivery and mobile/keyboard flows. No credentials or live database were available for these checks.
6. Configure the old host to redirect to the verified new hostname. The old host currently redirects to Vercel SSO; Vercel domain settings were not directly accessible, although the requested hostname now serves the successful production deployment.
7. Notification provider delivery history is not persisted or shown in the admin UI.
8. An Auth user with payment-backed orders cannot currently be deleted because the payment-to-order foreign key restricts the cascade. Decide customer data retention/erasure before adding account deletion.

## Environment variables

See [.env.example](.env.example). Supabase public URL/anon key are browser build variables; the Supabase service-role key and optional Resend/WhatsApp credentials are server-only. Set `VITE_SITE_URL=https://ayos-wears.vercel.app` in Vercel Production. Never prefix secrets with `VITE_`.

## Deployment

Vercel hosts the TanStack Start app through Nitro's Vercel preset: `NITRO_PRESET=vercel pnpm build` produces the Vercel Build Output API directory. The Vercel project should use Node 24 and that build command. The latest commit is `69e4650`; its Vercel check succeeded, and the production homepage and authentication callback returned HTTP 200 with the expected canonical hostname. Netlify configuration and function files remain for the legacy environment. No database migration was created. Supabase configuration and authenticated end-to-end checks remain outstanding.
