-- ═══════════════════════════════════════════════════════════
-- CONSOLIDATED SCHEMA - Monica (Amplify Gen 3 Managed Postgres)
-- ═══════════════════════════════════════════════════════════
-- Merged from 8 incremental migrations into a single fresh schema.
-- Apply on a clean database for Amplify Gen 3 redeployment.
--
-- Tables: profiles, generations, references, admin_account_tombstones
-- ═══════════════════════════════════════════════════════════

-- ── 1. PROFILES ─────────────────────────────────────────────
-- Upserted once at first sign-in (Google OAuth or email/password).

create table public.profiles (
  id          text not null primary key default auth.uid(),
  name        text not null default '',
  email       text not null default '',
  avatar_url  text not null default '',
  plan        text not null default 'free',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint profiles_id_fk foreign key (id) references auth."user"(id) on delete cascade
);

create index profiles_id_idx on public.profiles (id);

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles for select
  to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles for insert
  to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update
  to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

grant select, insert, update, delete on public.profiles to authenticated;

-- ── 2. GENERATIONS ──────────────────────────────────────────
-- Stores every image Monica generates: the full creative brief,
-- the LLM-optimized prompt, model used, S3 key, sharing token,
-- and external click count.
--
-- S3 layout: output/{owner_id}/{generation_id}.png

create table public.generations (
  id               uuid not null default gen_random_uuid() primary key,
  owner_id         text not null default auth.uid() references auth."user"(id) on delete cascade,

  -- Creative brief (what the user chose in Studio)
  user_prompt      text not null default '',
  vibes            text[] not null default '{}',
  moods            text[] not null default '{}',
  purpose          text not null default '',
  platform         text not null default '',
  format           text not null default '',
  ratio            text not null default '',
  width            int not null default 0,
  height           int not null default 0,
  variation_mode   text not null default 'product',
  variation_index  int not null default 0,

  -- Generation output
  llm_prompt       text not null default '',
  model            text not null default '',
  s3_key           text not null default '',
  image_url        text not null default '',

  -- User actions
  favorite         boolean not null default false,
  notes            text not null default '',

  -- Sharing (NULL = private, non-null = public via /share/{token})
  share_token      text unique,

  -- External click count (excludes owner views)
  click_count      int not null default 0,

  created_at       timestamptz not null default now()
);

create index generations_owner_idx on public.generations (owner_id);
create index generations_created_idx on public.generations (created_at desc);
create index generations_share_token_idx on public.generations (share_token)
  where share_token is not null;

alter table public.generations enable row level security;

create policy "generations_select_own" on public.generations for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "generations_insert_own" on public.generations for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "generations_update_own" on public.generations for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "generations_delete_own" on public.generations for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.generations to authenticated;

-- Atomic increment function for click counting.
-- Uses security definer to bypass RLS (called from public image proxy).
-- Only increments when the image is unlocked (share_token IS NOT NULL).
create or replace function public.increment_click_count(gen_id uuid)
returns void
language sql
security definer
as $$
  update public.generations
  set click_count = click_count + 1
  where id = gen_id and share_token is not null;
$$;

grant execute on function public.increment_click_count(uuid) to authenticated, anon;

-- ── 3. REFERENCES ───────────────────────────────────────────
-- Stores metadata for user-uploaded product photos.
-- The actual file lives in S3.
--
-- S3 layout: input/{owner_id}/{reference_id}/{original_filename}

create table public.references (
  id            uuid not null default gen_random_uuid() primary key,
  owner_id      text not null default auth.uid() references auth."user"(id) on delete cascade,

  name          text not null default '',
  s3_key        text not null default '',
  content_type  text not null default '',
  size_bytes    bigint not null default 0,
  source        text not null default 'upload',

  created_at    timestamptz not null default now()
);

create index references_owner_idx on public.references (owner_id);
create index references_created_idx on public.references (created_at desc);

alter table public.references enable row level security;

create policy "references_select_own" on public.references for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "references_insert_own" on public.references for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "references_update_own" on public.references for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "references_delete_own" on public.references for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.references to authenticated;

-- ── 4. ADMIN ACCOUNT TOMBSTONES ─────────────────────────────
-- GDPR-compliant deletion analytics.
--
-- Design principles (following BabySea's tombstone pattern):
--   • NO foreign keys - completely standalone, survives all cascades.
--   • NO PII - only the user UUID (dead reference after deletion),
--     aggregate numbers, and dates.
--   • Stats JSONB contains only platform-side aggregate numbers
--     (generation counts, click totals, platform/vibe/mood breakdowns)
--     - never prompts, image URLs, notes, or user-generated content.

create table public.admin_account_tombstones (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null,                        -- dead ref, intentionally no FK
  deleted_at  timestamptz not null default now(),
  stats       jsonb not null default '{}'::jsonb    -- aggregate numbers only, no PII
);

create index admin_account_tombstones_deleted_at_idx
  on public.admin_account_tombstones (deleted_at);

-- RLS enabled with no policies = only service-role can read (admin-only)
alter table public.admin_account_tombstones enable row level security;

-- Authenticated can insert (delete handler writes before cascade)
grant insert on public.admin_account_tombstones to authenticated;
