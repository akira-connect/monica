import type { SocialSize } from './types';

/** Pinterest - buffer.com/resources/social-media-image-sizes 2026 */
export const PINTEREST_SIZES: readonly SocialSize[] = [
  {
    id: 'pin-profile-photo',
    platform: 'Pinterest',
    format: 'Profile Photo',
    ratio: '1:1',
    width: 165,
    height: 165,
  },
  {
    id: 'pin-cover',
    platform: 'Pinterest',
    format: 'Cover Photo',
    ratio: '16:9',
    width: 800,
    height: 450,
  },
  {
    id: 'pin-post',
    platform: 'Pinterest',
    format: 'Post',
    ratio: '2:3',
    width: 1000,
    height: 1500,
  },
  {
    id: 'pin-pins',
    platform: 'Pinterest',
    format: 'Pins',
    ratio: '2:3',
    width: 1000,
    height: 1500,
  },
] as const;
