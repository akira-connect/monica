/** Free tier quota limits */
export const QUOTA = {
  /** Maximum successful image generations per user */
  MAX_GENERATIONS: 20,
  /** Estimated input tokens per prompt engineering call */
  PROMPT_INPUT_TOKENS: 1_350,
  /** Estimated output tokens per prompt engineering call */
  PROMPT_OUTPUT_TOKENS: 120,
  /** Estimated input tokens per caption call */
  CAPTION_INPUT_TOKENS: 750,
  /** Estimated output tokens per caption call */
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
