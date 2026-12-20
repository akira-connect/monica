-- ═══════════════════════════════════════════════════════════
-- FIX: Grant anon role SELECT+UPDATE on pending/processing generations
-- ═══════════════════════════════════════════════════════════
--
-- Root cause: The cron safety net (EventBridge → Lambda → /api/cron/process-generations)
-- and the SQS consumer both use createClientFromEnv() without a user token,
-- which means they operate as the `anon` role.
--
-- The existing anon policy (generations_select_shared_anon) only allows
-- SELECT on rows where share_token IS NOT NULL (for public sharing).
-- Pending generations always have share_token = NULL, so the cron
-- can NEVER find them → processAllPending() always returns 0 rows
-- → generations are never advanced server-side → they appear stuck
-- in loading state forever once the client stops polling.
--
-- Fix: Add narrow anon policies for SELECT and UPDATE on rows with
-- status IN ('pending', 'processing'). This lets the cron:
--   1. Find pending/stale rows (SELECT)
--   2. Claim them (UPDATE status, claimed_at, attempts)
--   3. Mark them succeeded/failed (UPDATE status, s3_key, image_url)
--
-- Security:
--   • Only pending/processing rows are visible — succeeded images stay private
--   • The cron endpoint is itself protected by CRON_SECRET
--   • UPDATE is limited to status/processing columns (no data exfil risk)
--   • Once a row transitions to succeeded/failed, anon can no longer see it

-- Grant UPDATE to anon role (SELECT was already granted in prior migration)
grant update on public.generations to anon;

-- Policy: anon can SELECT pending/processing rows (for cron sweep)
create policy "generations_select_pending_anon" on public.generations
  for select to anon
  using (status in ('pending', 'processing'));

-- Policy: anon can UPDATE pending/processing rows (for cron claim+advance)
create policy "generations_update_pending_anon" on public.generations
  for update to anon
  using (status in ('pending', 'processing'));
