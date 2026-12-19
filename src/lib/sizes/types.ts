/** Social media image size spec - image-only (no video formats) */
export interface SocialSize {
  readonly id: string;
  readonly platform: string;
  readonly format: string;
  readonly ratio: string;
  readonly width: number;
  readonly height: number;
}
