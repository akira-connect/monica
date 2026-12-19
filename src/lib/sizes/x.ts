import type { SocialSize } from './types';

/** X - buffer.com/resources/social-media-image-sizes 2026 */
export const X_SIZES: readonly SocialSize[] = [
  {
    id: 'x-profile-photo',
    platform: 'X',
    format: 'Profile Photo',
    ratio: '1:1',
    width: 400,
    height: 400,
  },
  {
    id: 'x-cover',
    platform: 'X',
    format: 'Cover Photo',
    ratio: '3:1',
    width: 1500,
    height: 500,
  },
  {
    id: 'x-post-square',
    platform: 'X',
    format: 'Post Square',
    ratio: '1:1',
    width: 1080,
    height: 1080,
  },
  {
    id: 'x-post-vertical',
    platform: 'X',
    format: 'Post Vertical',
    ratio: '4:5',
    width: 1080,
    height: 1350,
  },
  {
    id: 'x-post-horizontal',
    platform: 'X',
    format: 'Post Horizontal',
    ratio: '16:9',
    width: 1600,
    height: 900,
  },
  {
    id: 'x-link-image',
    platform: 'X',
    format: 'Link Image',
    ratio: '40:21',
    width: 1200,
    height: 630,
  },
] as const;
