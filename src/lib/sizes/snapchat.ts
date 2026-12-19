import type { SocialSize } from './types';

/** Snapchat - businesshelp.snapchat.com/s/article/top-snap-specs 2026 */
export const SNAPCHAT_SIZES: readonly SocialSize[] = [
  {
    id: 'snap-full-screen',
    platform: 'Snapchat',
    format: 'Full Screen Canvas',
    ratio: '9:16',
    width: 1080,
    height: 1920,
  },
] as const;
