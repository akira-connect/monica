export type { SocialSize } from './types';

export { FACEBOOK_SIZES } from './facebook';
export { INSTAGRAM_SIZES } from './instagram';
export { LINKEDIN_SIZES } from './linkedin';
export { MARKETPLACE_SIZES } from './marketplace';
export { PINTEREST_SIZES } from './pinterest';
export { SNAPCHAT_SIZES } from './snapchat';
export { TIKTOK_SIZES } from './tiktok';
export { X_SIZES } from './x';
export { YOUTUBE_SIZES } from './youtube';

// Combined - all platforms, alphabetical by platform name
import { FACEBOOK_SIZES } from './facebook';
import { INSTAGRAM_SIZES } from './instagram';
import { LINKEDIN_SIZES } from './linkedin';
import { MARKETPLACE_SIZES } from './marketplace';
import { PINTEREST_SIZES } from './pinterest';
import { SNAPCHAT_SIZES } from './snapchat';
import { TIKTOK_SIZES } from './tiktok';
import { X_SIZES } from './x';
import { YOUTUBE_SIZES } from './youtube';

/**
 * All sizes combined.
 * Order: Social media first (Facebook → Instagram → LinkedIn → Pinterest →
 * Snapchat → TikTok → X → YouTube), then Marketplace alphabetically.
 * Matches _PLATFORM_SIZES.md source of truth.
 */
export const ALL_SIZES = [
  ...FACEBOOK_SIZES,
  ...INSTAGRAM_SIZES,
  ...LINKEDIN_SIZES,
  ...PINTEREST_SIZES,
  ...SNAPCHAT_SIZES,
  ...TIKTOK_SIZES,
  ...X_SIZES,
  ...YOUTUBE_SIZES,
  ...MARKETPLACE_SIZES,
] as const;

export type SizeId = (typeof ALL_SIZES)[number]['id'];
