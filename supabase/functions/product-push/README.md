# AYO'S WEARS customer push notifications

The feature uses browser Web Push, a root-scoped service worker, Supabase Auth/RLS for customer subscription management, and the Supabase `product-push` Edge Function for delivery.

## Required Supabase Edge Function secrets

Set these in the Supabase Dashboard under **Edge Functions → Secrets**:

- `VAPID_PUBLIC_KEY`: the public VAPID key paired with the private key.
- `VAPID_PRIVATE_KEY`: the private VAPID key. Keep this server-side; never add it to Vercel or client code.
- `VAPID_SUBJECT`: a valid contact URI, such as `mailto:store@example.com`.

The public key must match Vercel's `VITE_WEB_PUSH_PUBLIC_KEY` environment variable. Generate a new P-256 VAPID pair if the private key is not available, then update both values together.

## Deploy

The `push_subscriptions` table migration is applied to the connected production Supabase project. The `product-push` Edge Function is deployed. If redeploying after changes, run:

```bash
supabase functions deploy product-push
```

The function authenticates the caller and checks `profiles.role = 'administrator'` before it sends anything.

## Customer experience

Customers sign in, open **Account → Settings**, and explicitly enable store notifications on each device/browser. Supported browsers can then show notifications while the store is not open. Customers can turn them off from the same settings panel.

## Automatic product events

- A newly published available product sends a new-piece alert.
- A newly published product marked as a new arrival sends a new-arrival alert.
- An existing unavailable product becoming available sends a restock alert.
- Marking an existing available product as a new arrival sends a new-arrival alert.

Each event also creates a customer-specific in-app announcement notification. Browser push delivery requires customer permission and the VAPID secrets above.
