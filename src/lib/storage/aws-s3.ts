/**
 * S3 Storage Helper for Monica
 *
 * S3 layout:
 *   input/{user_id}/{reference_id}/{filename}   - uploaded product photos
 *   output/{user_id}/{generation_id}.png        - generated images
 *
 * Uses the S3 integration variables injected by Amplify:
 *   BUCKET_NAME, BUCKET_REGION
 */

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Lazy-init so the app builds without S3 env vars.
let _s3: S3Client | null = null;

function getS3(): S3Client {
  if (!_s3) {
    _s3 = new S3Client({ region: process.env.BUCKET_REGION || 'us-east-1' });
  }
  return _s3;
}

function getBucket(): string {
  const bucket = process.env.BUCKET_NAME;
  if (!bucket) throw new Error('BUCKET_NAME is not configured.');
  return bucket;
}

// ── Keys ─────────────────────────────────────────────────

export function inputKey(
  userId: string,
  referenceId: string,
  filename: string,
): string {
  return `input/${userId}/${referenceId}/${filename}`;
}

export function outputKey(userId: string, generationId: string): string {
  return `output/${userId}/${generationId}.png`;
}

export function profilePhotoKey(userId: string, ext = 'png'): string {
  return `profile-photo/${userId}/avatar.${ext}`;
}

// ── Upload ───────────────────────────────────────────────

export async function uploadToS3(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string,
): Promise<void> {
  await getS3().send(
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

// ── Download (for copying Runway CDN → S3) ───────────────

export async function copyUrlToS3(
  sourceUrl: string,
  key: string,
): Promise<void> {
  const res = await fetch(sourceUrl);
  if (!res.ok) throw new Error(`Failed to fetch ${sourceUrl}: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  await uploadToS3(key, buffer, 'image/png');
}

// ── Presigned URLs ───────────────────────────────────────

/** Presigned PUT URL for browser-direct uploads (bypasses 6MB body cap). */
export async function getUploadUrl(
  key: string,
  contentType: string,
  expiresIn = 3600,
): Promise<string> {
  return getSignedUrl(
    getS3(),
    new PutObjectCommand({
      Bucket: getBucket(),
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn },
  );
}

/** Presigned GET URL for serving images from S3. */
export async function getDownloadUrl(
  key: string,
  expiresIn = 86400,
): Promise<string> {
  return getSignedUrl(
    getS3(),
    new GetObjectCommand({
      Bucket: getBucket(),
      Key: key,
    }),
    { expiresIn },
  );
}

/** Fetch the raw object from S3 (for server-side streaming). */
export async function getFromS3(key: string) {
  const res = await getS3().send(
    new GetObjectCommand({
      Bucket: getBucket(),
      Key: key,
    }),
  );
  return res;
}

// ── Exists ───────────────────────────────────────────────

export async function objectExists(key: string): Promise<boolean> {
  try {
    await getS3().send(
      new HeadObjectCommand({
        Bucket: getBucket(),
        Key: key,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

// ── Delete ───────────────────────────────────────────────

export async function deleteFromS3(key: string): Promise<void> {
  await getS3().send(
    new DeleteObjectCommand({
      Bucket: getBucket(),
      Key: key,
    }),
  );
}
