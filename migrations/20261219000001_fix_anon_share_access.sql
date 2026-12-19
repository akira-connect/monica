-- Fix: allow anonymous access to SHARED (unlocked) generations only.
--
-- Root cause: /share/{token} and /api/image/{id} use getBackend() which
-- runs as `anon` role. Without a grant + policy, the query silently
-- returns null — the share page and public image proxy both show 404.
--
-- This adds a narrow anon SELECT policy that only exposes rows where
-- share_token IS NOT NULL (i.e., the user has explicitly unlocked the image).
--
-- Security:
--   • Only unlocked rows are visible to anon — private images stay hidden
--   • share_token is 128-bit random (22 chars base64url) — unguessable
--   • /api/image/[id] has its own share_token != NULL check as defense-in-depth
--   • anon gets SELECT only — no insert/update/delete

-- Grant SELECT to anon role (required before policies can take effect)
grant select on public.generations to anon;

-- Policy: anon can only see rows where share_token is not null (unlocked)
create policy "generations_select_shared_anon" on public.generations
  for select to anon
  using (share_token is not null);
