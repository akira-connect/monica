-- Add real Bedrock token usage columns to generations table.
-- Stores actual input/output tokens returned by Amazon Nova 2 Lite
-- for both prompt engineering and caption generation.

alter table public.generations
  add column if not exists prompt_input_tokens int not null default 0,
  add column if not exists prompt_output_tokens int not null default 0,
  add column if not exists caption_input_tokens int not null default 0,
  add column if not exists caption_output_tokens int not null default 0;
