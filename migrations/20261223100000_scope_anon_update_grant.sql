-- ═══════════════════════════════════════════════════════════
-- SECURITY: Scope anon UPDATE grant to specific columns only
-- ═══════════════════════════════════════════════════════════
--
-- The prior migration (20261220000000) granted:
--   grant update on public.generations to anon;
--
-- This gives anon UPDATE on ALL columns of pending/processing rows
-- (bounded by the RLS policy). The cron/SQS worker only needs to
-- update state-machine columns:
--   status, claimed_at, attempts, error, s3_key, image_url, task_id
--
-- A broad grant lets a crafted anon request rewrite owner_id,
-- llm_prompt, user_prompt, or other data columns on any pending row.
--
-- Fix: Revoke the table-level UPDATE, re-grant on specific columns.
-- Per AWS Amplify Gen 3 best practice: "Grant only what a policy covers."
-- (backend-auth-grants-rls.md)

-- Revoke the overly broad table-level UPDATE grant
revoke update on public.generations from anon;

-- Re-grant UPDATE on only the columns the cron/SQS worker touches
grant update (
  status,
  claimed_at,
  attempts,
  error,
  s3_key,
  image_url,
  task_id
) on public.generations to anon;
