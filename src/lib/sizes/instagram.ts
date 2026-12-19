import type { SocialSize } from './types';

/** Instagram - buffer.com/resources/social-media-image-sizes 2026 */
export const INSTAGRAM_SIZES: readonly SocialSize[] = [
  {
    id: 'ig-profile-photo',
    platform: 'Instagram',
    format: 'Profile Photo',
    ratio: '1:1',
    width: 320,
    height: 320,
  },
  {
    id: 'ig-post-square',
    platform: 'Instagram',
    format: 'Post Square',
    ratio: '1:1',
    width: 1080,
    height: 1080,
  },
  {
    id: 'ig-post-vertical-1',
    platform: 'Instagram',
    format: 'Post Vertical 1',
    ratio: '4:5',
    width: 1080,
    height: 1350,
  },
  {
    id: 'ig-post-vertical-2',
    platform: 'Instagram',
    format: 'Post Vertical 2',
    ratio: '3:4',
    width: 1080,
    height: 1440,
  },
  {
    id: 'ig-post-horizontal',
    platform: 'Instagram',
    format: 'Post Horizontal',
    ratio: '1.91:1',
    width: 1080,
    height: 566,
  },
  {
    id: 'ig-stories',
    platform: 'Instagram',
    format: 'Stories',
    ratio: '9:16',
    width: 1080,
    height: 1920,
  },
  {
    id: 'ig-reels-thumbnails',
    platform: 'Instagram',
    format: 'Reels Thumbnails',
    ratio: '9:16',
    width: 1080,
    height: 1920,
  },
] as const;
