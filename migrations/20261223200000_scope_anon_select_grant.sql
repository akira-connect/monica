-- ═══════════════════════════════════════════════════════════
-- SECURITY: Scope anon SELECT to exclude private columns
-- ═══════════════════════════════════════════════════════════
--
-- The table-level SELECT grant to anon (from 20261219000001) exposes
-- ALL columns on rows matched by anon RLS policies. The `notes` column
-- contains private user annotations that should never be visible to
-- anonymous callers (cron worker, share page, public image proxy).
--
-- Fix: Revoke table-level SELECT and re-grant on specific columns,
-- excluding `notes` and internal processing columns (`deleted_at`,
-- `caption_input_tokens`, `caption_output_tokens`).
--
-- Two anon RLS policies control which ROWS anon can see:
--   1. generations_select_shared_anon: share_token IS NOT NULL (share page)
--   2. generations_select_pending_anon: status IN ('pending','processing') (cron)
--
-- Column-level grants control which COLUMNS anon can read on those rows.

-- Step 1: Revoke the table-level SELECT grant for anon
revoke select on public.generations from anon;

-- Step 2: Re-grant SELECT excluding private columns
grant select (
  -- Identity + state machine (cron worker needs these)
  id, owner_id, task_id, status, claimed_at, attempts, error,
  created_at, s3_key, image_url,
  -- Display columns (share page needs these)
  user_prompt, llm_prompt, vibes, moods, purpose,
  platform, format, ratio, width, height,
  variation_mode, variation_index, model,
  favorite, share_token, click_count, has_reference,
  -- Token usage (profile export uses authenticated role, not anon)
  prompt_input_tokens, prompt_output_tokens
) on public.generations to anon;

-- Columns NOT granted to anon:
--   notes              (private user annotations)
--   deleted_at         (internal soft-delete state)
--   caption_input_tokens, caption_output_tokens (internal billing data)

