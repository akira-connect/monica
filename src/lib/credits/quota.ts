/** Free tier quota limits */
export const QUOTA = {
  /** Maximum successful image generations per user */
  MAX_GENERATIONS: 20,
  /** Estimated input tokens per prompt engineering call.
   *  System prompt (~1,500 tokens) + user message with vibes, moods,
   *  variation directives, and framing reminders (~300-500 tokens). */
  PROMPT_INPUT_TOKENS: 2_000,
  /** Estimated output tokens per prompt engineering call.
   *  60-120 word photographer brief ≈ 80-160 tokens. */
  PROMPT_OUTPUT_TOKENS: 150,
  /** Estimated input tokens per caption call.
   *  System prompt (~950 tokens) + user message (~50 tokens). */
  CAPTION_INPUT_TOKENS: 1_000,
  /** Estimated output tokens per caption call.
   *  25-30 words + 3 hashtags ≈ 40-50 tokens. */
  CAPTION_OUTPUT_TOKENS: 50,
} as const;

/** Estimate total prompt tokens from generation count (each gen = 1 Bedrock call per variation) */
export function estimatePromptTokens(generationCount: number): number {
  return (
    generationCount * (QUOTA.PROMPT_INPUT_TOKENS + QUOTA.PROMPT_OUTPUT_TOKENS)
  );
}

/** Estimate total caption tokens from caption count */
export function estimateCaptionTokens(captionCount: number): number {
  return (
    captionCount * (QUOTA.CAPTION_INPUT_TOKENS + QUOTA.CAPTION_OUTPUT_TOKENS)
  );
}
