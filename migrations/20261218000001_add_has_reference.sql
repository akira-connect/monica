-- Add has_reference flag to generations table.
-- Tracks whether a reference image was sent to Runway for image-to-image generation.
-- Only set to true when the generation succeeds (saved via /api/generate/save).

alter table public.generations
  add column if not exists has_reference boolean not null default false;
