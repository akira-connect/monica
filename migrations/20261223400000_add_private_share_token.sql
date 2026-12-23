-- ═══════════════════════════════════════════════════════════
-- ADD: Separate private_share_token column
-- ═══════════════════════════════════════════════════════════
--
-- Decouples private share links (/share/{token}) from the public
-- link's lock/unlock mechanism (share_token).
--
-- Before: share_token controlled both links. Locking (nulling share_token)
-- killed the private link too, and unlocking generated a new token.
--
-- After:
--   • share_token     → controls public link (/api/image/{id}) lock/unlock
--   • private_share_token → stable private link (/share/{token}), independent
--     of lock state. Only changes when user explicitly regenerates.

alter table public.generations
  add column private_share_token text unique;

create index generations_private_share_token_idx
  on public.generations (private_share_token)
  where private_share_token is not null;

-- Migrate existing share_tokens: copy to private_share_token so existing
-- shared images keep their /share/{token} URLs working.
update public.generations
  set private_share_token = share_token
  where share_token is not null and private_share_token is null;

-- Update anon SELECT grant to include private_share_token
revoke select on public.generations from anon;

grant select (
  id, owner_id, task_id, status, claimed_at, attempts, error,
  created_at, s3_key, image_url, deleted_at,
  user_prompt, llm_prompt, vibes, moods, purpose,
  platform, format, ratio, width, height,
  variation_mode, variation_index, model,
  favorite, share_token, private_share_token, click_count, has_reference,
  prompt_input_tokens, prompt_output_tokens
) on public.generations to anon;

-- Anon RLS for share page: allow SELECT where private_share_token IS NOT NULL
-- (replaces the old policy that checked share_token for the share page)
drop policy if exists "generations_select_shared_anon" on public.generations;

create policy "generations_select_shared_anon" on public.generations
  for select to anon
  using (share_token is not null or private_share_token is not null);
