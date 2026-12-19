/**
 * Download helpers for Monica
 *
 * - downloadImage: single image download via blob
 * - downloadAllAsZip: multiple images bundled into a ZIP
 */

import { zipSync } from 'fflate';

/** Download a single image by fetching as blob and triggering save. */
export async function downloadImage(
  url: string,
  filename: string,
): Promise<void> {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(blobUrl);
  } catch {
    window.open(url, '_blank');
  }
}

/** Download multiple images as a single ZIP file. */
export async function downloadAllAsZip(
  images: { url: string; filename: string }[],
): Promise<void> {
  const files: Record<string, Uint8Array> = {};

  await Promise.all(
    images.map(async ({ url, filename }) => {
      try {
        const res = await fetch(url);
        const buffer = await res.arrayBuffer();
        files[filename] = new Uint8Array(buffer);
      } catch {
        // Skip failed downloads
      }
    }),
  );

  if (Object.keys(files).length === 0) return;

  const zipped = zipSync(files, { level: 0 }); // no compression for images
  const blob = new Blob([zipped], { type: 'application/zip' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = 'monica-images.zip';
  a.click();
  URL.revokeObjectURL(blobUrl);
}
