import type { SocialSize } from './types';

/** YouTube - buffer.com/resources/social-media-image-sizes 2026 */
export const YOUTUBE_SIZES: readonly SocialSize[] = [
  {
    id: 'yt-profile-photo',
    platform: 'YouTube',
    format: 'Profile Photo',
    ratio: '1:1',
    width: 800,
    height: 800,
  },
  {
    id: 'yt-cover',
    platform: 'YouTube',
    format: 'Cover Photo',
    ratio: '16:9',
    width: 2560,
    height: 1440,
  },
  {
    id: 'yt-thumb',
    platform: 'YouTube',
    format: 'Video Thumbnail',
    ratio: '16:9',
    width: 1280,
    height: 720,
  },
] as const;
