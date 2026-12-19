import type { SocialSize } from './types';

/** LinkedIn - buffer.com/resources/social-media-image-sizes 2026 */
export const LINKEDIN_SIZES: readonly SocialSize[] = [
  {
    id: 'li-profile-photo',
    platform: 'LinkedIn',
    format: 'Profile Photo',
    ratio: '1:1',
    width: 400,
    height: 400,
  },
  {
    id: 'li-cover-profiles',
    platform: 'LinkedIn',
    format: 'Cover Photo Profiles',
    ratio: '4:1',
    width: 1584,
    height: 396,
  },
  {
    id: 'li-cover-company',
    platform: 'LinkedIn',
    format: 'Cover Company Pages',
    ratio: '5.91:1',
    width: 1128,
    height: 191,
  },
  {
    id: 'li-post-square',
    platform: 'LinkedIn',
    format: 'Post Square',
    ratio: '1:1',
    width: 1080,
    height: 1080,
  },
  {
    id: 'li-post-vertical',
    platform: 'LinkedIn',
    format: 'Post Vertical',
    ratio: '4:5',
    width: 1080,
    height: 1350,
  },
  {
    id: 'li-post-horizontal',
    platform: 'LinkedIn',
    format: 'Post Horizontal',
    ratio: '3:1',
    width: 1080,
    height: 360,
  },
  {
    id: 'li-link-image',
    platform: 'LinkedIn',
    format: 'Link Image',
    ratio: '400:209',
    width: 1200,
    height: 627,
  },
] as const;
