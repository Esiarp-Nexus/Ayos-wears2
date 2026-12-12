# AGENTS.md — AYO'S WEARS

Read **PLAN.md** first. It lists what is done and the next milestones.

## Architecture
- TanStack Start server routes live in `src/routes/`; `/api/create-order`, `/api/submit-payment-proof`, `/api/payment-review` and `/api/notifications` expose server-side operations.
- TanStack Start file routes live in `src/routes/`. `/` is the entry page, `/login` and `/reset-password` are customer auth, `/admin/login` is administrator login, and `/shop/*` is the customer dashboard (layout in `routes/shop.tsx`).
- `src/data/fixtures.ts` holds STUB data that mirrors the planned Supabase tables. Swap the accessors at the bottom of the file for real queries. Never hardcode prices or WhatsApp numbers elsewhere.
- `src/lib/store.tsx` holds cart, wishlist, preview session, notification read-state and toasts, saved on the device under `ayos-store-v1`.
- `src/lib/theme.tsx` sets `data-theme` on `<html>` before paint and saves the choice under `ayos-theme`.
- `src/lib/format.ts` has the Naira formatter and `img()`: Supabase public Storage images use Supabase's image transformation endpoint; other images retain their original URL. Use `<Photo>` for responsive sizing and browser-side cropping.
- `src/lib/seo.ts` provides a `seo()` helper for page heads. `VITE_SITE_URL` configures the public canonical origin; Vercel preview builds use their preview hostname. Mark private pages `noindex`.
- Supabase provides Postgres, authentication and Storage. Product images live in the public `product-images` bucket; payment proofs remain private. Do not move, delete or rewrite existing stored images.
- Vercel hosts the app. `vite.config.ts` selects Nitro's Vercel preset when `NITRO_PRESET=vercel` or `VERCEL=1`; retain the Netlify plugin/configuration for the legacy environment.

## Conventions
- The design classes (`.glass`, `.btn-primary`, `.btn-glass`, `.icon-btn`, `.field`, `.chip`, `.eyebrow`, `.display`) are defined in `src/styles.css` inside `@layer components`, so Tailwind utilities can override them. Use CSS variables (`--accent`, `--text`, `--muted`), never fixed colours that only suit one theme.
- Only two roles exist: customer and administrator. No tailor role, and no public admin registration.
- Secrets (Supabase service role and optional email/WhatsApp credentials) stay server-side. Calculate prices on the server.
