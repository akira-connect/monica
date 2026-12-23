import { NextRequest, NextResponse } from 'next/server';
import { getDownloadUrl, getFromS3 } from '@/lib/storage/aws-s3';
import { getServerSession } from '@/lib/authentication/auth';

/**
 * S3 image proxy with edge caching.
 *
 * GET /api/image?key=output/userId/123.png
 *
 * Generated images (output/*):
 *   Streamed directly through the server with cache-friendly headers.
 *   Amplify's CloudFront caches the response at edge locations worldwide.
 *   Browser caches for 1 hour, CloudFront caches for 24 hours.
 *   Generated images are immutable (content never changes for a given key).
 *
 * Reference images (input/*):
 *   302 redirect to a presigned S3 URL (1-hour expiry).
 *   These are less frequent and may be re-uploaded, so no edge caching.
 *
 * Profile photos (profile-photo/*):
 *   302 redirect to a presigned S3 URL (1-hour expiry).
 *   Avatars can change, so presigned URLs are more appropriate.
 *
 * Security:
 *   - Requires authentication (session cookie)
 *   - Verifies the authenticated user owns the requested key
 *   - Only allows output/, input/, profile-photo/ key prefixes
 *   - Blocks path traversal (.. and //)
 *
 * S3 key layout:
 *   output/{userId}/{generationId}.png
 *   input/{userId}/{referenceId}/{filename}
 *   profile-photo/{userId}/avatar.{ext}
 *
 * The second path segment is always the owner's userId.
 */
export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get('key');
  if (!key) {
    return NextResponse.json(
      { error: 'Missing key' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  // Path validation: only allow safe prefixes
  const ALLOWED_PREFIXES = ['output/', 'input/', 'profile-photo/'];
  if (!ALLOWED_PREFIXES.some((p) => key.startsWith(p))) {
    return NextResponse.json(
      { error: 'Invalid key' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  // Block path traversal
  if (key.includes('..') || key.includes('//')) {
    return NextResponse.json(
      { error: 'Invalid key' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  // Auth gate: verify the session user owns this key.
  // All S3 keys follow {prefix}/{userId}/... so the userId is the second segment.
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'Not authenticated' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const segments = key.split('/');
  // output/{userId}/... → segments[1]
  // input/{userId}/...  → segments[1]
  // profile-photo/{userId}/... → segments[1]
  const keyUserId = segments[1];
  if (!keyUserId || keyUserId !== session.user.id) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    // Generated images: stream with edge-cache headers
    if (key.startsWith('output/')) {
      const s3Res = await getFromS3(key);
      const body = s3Res.Body;

      if (!body) {
        return NextResponse.json(
          { error: 'Image not found' },
          { status: 404, headers: { 'Cache-Control': 'no-store' } },
        );
      }

      return new NextResponse(body.transformToWebStream(), {
        status: 200,
        headers: {
          'Content-Type': s3Res.ContentType || 'image/png',
          'Content-Length': String(s3Res.ContentLength || ''),
          // Browser: 1 hour. CloudFront edge: 24 hours.
          // immutable: content at this key never changes (UUID-based).
          // stale-while-revalidate: serve stale for 1 day while revalidating.
          'Cache-Control':
            'public, max-age=3600, s-maxage=86400, immutable, stale-while-revalidate=86400',
        },
      });
    }

    // References: stream directly from S3 (no redirect, avoids CORS issues)
    if (key.startsWith('input/')) {
      const s3Res = await getFromS3(key);
      const body = s3Res.Body;

      if (!body) {
        return NextResponse.json(
          { error: 'Image not found' },
          { status: 404, headers: { 'Cache-Control': 'no-store' } },
        );
      }

      return new NextResponse(body.transformToWebStream(), {
        status: 200,
        headers: {
          'Content-Type': s3Res.ContentType || 'image/png',
          'Content-Length': String(s3Res.ContentLength || ''),
          'Cache-Control': 'private, max-age=3600',
        },
      });
    }

    // Profile photos: presigned URL redirect
    const url = await getDownloadUrl(key, 3600);
    return NextResponse.redirect(url);
  } catch {
    return NextResponse.json(
      { error: 'Failed to get image' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
