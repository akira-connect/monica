-- ═══════════════════════════════════════════════════════════
-- FIX: Add deleted_at to anon SELECT grant
-- ═══════════════════════════════════════════════════════════
--
-- The share page query filters .is('deleted_at', null) to exclude
-- soft-deleted images. But 20261223200000 excluded deleted_at from
-- the anon SELECT grant, so the query returns no rows - breaking
-- the share page with "Not Found".
--
-- Fix: Revoke and re-grant with deleted_at included.

revoke select on public.generations from anon;

grant select (
  id, owner_id, task_id, status, claimed_at, attempts, error,
  created_at, s3_key, image_url, deleted_at,
  user_prompt, llm_prompt, vibes, moods, purpose,
  platform, format, ratio, width, height,
  variation_mode, variation_index, model,
  favorite, share_token, click_count, has_reference,
  prompt_input_tokens, prompt_output_tokens
) on public.generations to anon;
