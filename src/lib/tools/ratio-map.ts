/**
 * Social Media Ratio → Model Native Ratio mapping
 *
 * Users pick social media sizes (e.g. "1:1", "9:16", "1.91:1").
 * Runway models need native pixel ratios (e.g. "1024:1024", "832:1248").
 * This file bridges the gap so the API route just passes our ratio string.
 *
 * Sources:
 *   - Social media ratios: src/lib/sizes/*.ts (from buffer.com/resources/social-media-image-sizes)
 *   - nano_banana_3 ratios: docs/model-schema/nano_banana_3.json
 *   - gpt_image_2_6_sunburst ratios: docs/model-schema/gpt_image_2_6_sunburst.json
 */

/** All social media ratios used across our size definitions */
export const SOCIAL_RATIOS = [
  '1:1',
  '1:2',
  '4:5',
  '2:3',
  '69:100',
  '3:4',
  '9:16',
  '3:2',
  '4:3',
  '16:9',
  '40:21',
  '400:209',
  '1.91:1',
  '1.92:1',
  '2.7:1',
  '3:1',
  '4:1',
  '5.91:1',
] as const;

export type SocialRatio = (typeof SOCIAL_RATIOS)[number];

/**
 * nano_banana_3 (Google) - native pixel ratios
 * Best match for each social media ratio from the model's 56 options.
 */
export const NANO_BANANA_3_RATIOS: Record<SocialRatio, string> = {
  '1:1': '1024:1024', // exact
  '1:2': '512:2048', // exact 1:4 (closest to 1:2)
  '4:5': '864:1152', // ~1:1.33 (close to 1:1.25)
  '2:3': '832:1248', // ~1:1.5 (close to 1:1.5)
  '69:100': '832:1248', // ~1:1.5 (closest to ~1:1.45)
  '3:4': '864:1152', // ~1:1.33
  '9:16': '832:1248', // ~1:1.5 (closest tall)
  '3:2': '1248:832', // ~1.5:1 (close to 1.5:1)
  '4:3': '1248:832', // ~1.5:1 (closest to 1.33:1)
  '16:9': '1248:832', // ~1.5:1 (closest wide)
  '40:21': '1248:832', // ~1.5:1 (closest to 1.9:1)
  '400:209': '1248:832', // ~1.5:1 (closest to 1.91:1)
  '1.91:1': '1248:832', // ~1.5:1 (closest to 1.91:1)
  '1.92:1': '1248:832', // ~1.5:1 (closest to 1.92:1)
  '2.7:1': '1493:640', // ~2.33:1 (closest ultra-wide)
  '3:1': '1493:640', // ~2.33:1
  '4:1': '2048:512', // exactly 4:1
  '5.91:1': '2048:512', // ~4:1 (closest extreme-wide)
};

/**
 * gpt_image_2_6_sunburst (OpenAI) - native pixel ratios
 * Best match for each social media ratio from the model's 31 options.
 */
export const GPT_IMAGE_RATIOS: Record<SocialRatio, string> = {
  '1:1': '1920:1920', // exact
  '1:2': '1088:1920', // ~1:1.76 (closest to 1:2)
  '4:5': '1536:1920', // exactly 4:5
  '2:3': '1280:1920', // exactly 2:3
  '69:100': '1280:1920', // ~1:1.5 (closest to ~1:1.45)
  '3:4': '1440:1920', // exactly 3:4
  '9:16': '1088:1920', // ~1:1.76
  '3:2': '1920:1280', // exactly 3:2
  '4:3': '1920:1440', // exactly 4:3
  '16:9': '1920:1088', // ~1.76:1 (close to 16:9)
  '40:21': '1920:1088', // ~1.76:1 (closest to 1.9:1)
  '400:209': '1920:1088', // ~1.76:1 (closest to 1.91:1)
  '1.91:1': '1920:1088', // ~1.76:1 (closest to 1.91:1)
  '1.92:1': '1920:1088', // ~1.76:1 (closest to 1.92:1)
  '2.7:1': '2048:880', // ~2.33:1 (closest ultra-wide)
  '3:1': '2912:1248', // ~2.33:1
  '4:1': '3840:1648', // ~2.33:1 (closest extreme-wide)
  '5.91:1': '3840:1648', // ~2.33:1 (closest extreme-wide)
};

/**
 * Resolve a social media ratio to a model's native pixel ratio.
 * Falls back to 1:1 if the ratio is not recognized.
 */
export function resolveModelRatio(
  model: 'nano_banana_3' | 'gpt_image_2_6_sunburst',
  socialRatio: string,
): string {
  const map =
    model === 'gpt_image_2_6_sunburst'
      ? GPT_IMAGE_RATIOS
      : NANO_BANANA_3_RATIOS;

  return map[socialRatio as SocialRatio] ?? map['1:1'];
}
