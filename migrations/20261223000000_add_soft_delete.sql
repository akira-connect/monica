-- Add soft-delete to generations for persistent quota counting.
-- Deleted generations keep their row (with deleted_at set) so the
-- lifetime quota count remains accurate even after image deletion.

alter table public.generations
  add column if not exists deleted_at timestamptz;

-- Index for efficient filtering of non-deleted rows.
create index if not exists generations_deleted_at_idx
  on public.generations (deleted_at)
  where deleted_at is null;
