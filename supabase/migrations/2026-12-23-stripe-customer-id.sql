-- ============================================================
--  Dave.AI: record the Stripe customer on the profile (2026-12-23)
--
--  The Stripe webhook now saves the customer id here when a plan is paid for.
--  The dashboard shows "Manage billing" only when this is set, and the webhook
--  uses it to find the account when a subscription is cancelled.
--
--  Run this in Supabase -> SQL Editor -> New query -> Run,
--  BEFORE deploying the matching stripe-webhook function.
--  Safe to run more than once. Nothing here changes who can write the column:
--  signed-in users still cannot update anything except name and firm, so only
--  the webhook (service-role key) can set it.
-- ============================================================

alter table public.profiles add column if not exists stripe_customer_id text;

create index if not exists profiles_stripe_customer_id_idx
  on public.profiles (stripe_customer_id)
  where stripe_customer_id is not null;
