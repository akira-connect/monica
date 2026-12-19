import { NextRequest, NextResponse } from 'next/server';
import { getBackend } from '@/lib/database/backend';
import { getFromS3 } from '@/lib/storage/aws-s3';
import { getServerSession } from '@/lib/authentication/auth';

/**
 * GET /api/image/[id]
 *
 * Public image proxy. Streams an image from S3 if the generation is "unlocked"
 * (has a share_token). Returns 403 if locked (no share_token).
 *
 * Tracks external clicks: increments click_count when the viewer is NOT the
 * image owner. Owner views (logged-in user viewing their own image) are excluded.
 *
 * Lock/Unlock:
 *   - Unlocked: share_token IS NOT NULL → image is publicly accessible
 *   - Locked:   share_token IS NULL     → 403 Forbidden
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id || id.includes('..')) {
    return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  }

  try {
    // Look up the generation - use server client (no auth needed, this is public)
    const backend = getBackend();
    const { data } = await backend
      .from('generations')
      .select('id, owner_id, s3_key, image_url, share_token')
      .eq('id', id)
      .single();

    if (!data) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Lock check: no share_token = locked
    if (!data.share_token) {
      return NextResponse.json(
        { error: 'This image is locked' },
        { status: 403 },
      );
    }

    // Track external clicks (fire-and-forget, exclude owner views)
    const session = await getServerSession().catch(() => null);
    const viewerId = session?.user?.id;
    if (viewerId !== data.owner_id) {
      Promise.resolve(
        backend.rpc('increment_click_count', { gen_id: id }),
      ).catch(() => {});
    }

    // Stream from S3 if we have an s3_key
    if (data.s3_key) {
      const s3Res = await getFromS3(data.s3_key);
      const body = s3Res.Body;

      if (!body) {
        return NextResponse.json(
          { error: 'Image not found in storage' },
          { status: 404 },
        );
      }

      // Convert SDK stream to web ReadableStream
      const webStream = body.transformToWebStream();

      return new NextResponse(webStream, {
        status: 200,
        headers: {
          'Content-Type': s3Res.ContentType || 'image/png',
          'Cache-Control': 'public, max-age=86400, s-maxage=604800',
          'Content-Length': String(s3Res.ContentLength || ''),
        },
      });
    }

    // Fallback: redirect to image_url (Runway CDN or similar)
    if (data.image_url) {
      return NextResponse.redirect(data.image_url, 302);
    }

    return NextResponse.json({ error: 'No image available' }, { status: 404 });
  } catch (err) {
    console.error('[/api/image/[id]] Error:', err);
    return NextResponse.json(
      { error: 'Failed to serve image' },
      { status: 500 },
    );
  }
}
