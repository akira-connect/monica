import type { SocialSize } from './types';

/** TikTok - buffer.com/resources/social-media-image-sizes 2026 */
export const TIKTOK_SIZES: readonly SocialSize[] = [
  {
    id: 'tiktok-profile-photo',
    platform: 'TikTok',
    format: 'Profile Photo',
    ratio: '1:1',
    width: 200,
    height: 200,
  },
  {
    id: 'tiktok-post',
    platform: 'TikTok',
    format: 'Post',
    ratio: '9:16',
    width: 1080,
    height: 1920,
  },
  {
    id: 'tiktok-stories',
    platform: 'TikTok',
    format: 'Stories',
    ratio: '9:16',
    width: 1080,
    height: 1920,
  },
] as const;
