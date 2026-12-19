-- ═══════════════════════════════════════════════════════════
-- ENTERPRISE TASK TRACKING - Runway fire-and-poll with recovery
-- ═══════════════════════════════════════════════════════════
--
-- Three advancement paths:
--   1. Inline:  POST /api/generate → processGeneration() in the same request
--   2. Client:  GET /api/generate/poll → poll-and-advance on every client poll
--   3. Cron:    GET /api/cron/process-generations → server-side sweep every 1 min
--
-- Design principles:
--   • Database-first: row is durable before any provider work begins
--   • Leased processing: claimed_at prevents duplicate workers
--   • Retry budget: attempts tracks processing tries (Sherin pattern)
--   • Stale recovery: cron reclaims rows where lease expired
--   • Idempotent advancement: status transitions use CAS guards
-- ═══════════════════════════════════════════════════════════

-- task_id: Runway task ID, written at task creation time
alter table public.generations
  add column if not exists task_id text not null default '';

-- status: pending → processing → succeeded | failed | cancelled
--   'pending'    = task submitted to Runway, waiting for worker pickup
--   'processing' = a worker has claimed this row and is actively polling
--   'succeeded'  = image saved to S3, final
--   'failed'     = generation failed permanently
--   'cancelled'  = generation was cancelled
--   '' (empty)   = legacy rows created before this migration
alter table public.generations
  add column if not exists status text not null default '';

-- claimed_at: worker lease timestamp (processing_claimed_at pattern)
-- If a worker crashes, the lease expires after STALE_CLAIM_MS (2 min).
-- Another worker can then reclaim the row.
alter table public.generations
  add column if not exists claimed_at timestamptz;

-- attempts: number of times a worker has tried to process this row (Sherin's budget)
-- After MAX_ATTEMPTS (3), the row is permanently failed.
alter table public.generations
  add column if not exists attempts int not null default 0;

-- error: machine-readable error info for debugging
alter table public.generations
  add column if not exists error text not null default '';

-- Index for fast lookup of pending/processing tasks (cron + page load)
create index if not exists generations_status_idx
  on public.generations (owner_id, status)
  where status in ('pending', 'processing');

-- Index for cron sweep: find all claimable rows across all users
create index if not exists generations_claimable_idx
  on public.generations (status, claimed_at)
  where status in ('pending', 'processing');
