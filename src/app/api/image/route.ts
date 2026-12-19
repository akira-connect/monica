import { NextRequest, NextResponse } from 'next/server';
import { getDownloadUrl } from '@/lib/storage/aws-s3';

/**
 * Proxy S3 images via presigned URLs.
 * GET /api/image?key=output/userId/123.png → 302 redirect to presigned S3 URL
 *
 * Only allows keys under output/ or input/ - prevents arbitrary S3 reads.
 */
export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get('key');
  if (!key) {
    return NextResponse.json({ error: 'Missing key' }, { status: 400 });
  }

  // Path validation: only allow output/ and input/ prefixes
  if (!key.startsWith('output/') && !key.startsWith('input/')) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 403 });
  }

  // Block path traversal
  if (key.includes('..') || key.includes('//')) {
    return NextResponse.json({ error: 'Invalid key' }, { status: 403 });
  }

  try {
    const url = await getDownloadUrl(key, 3600);
    return NextResponse.redirect(url);
  } catch {
    return NextResponse.json({ error: 'Failed to get image' }, { status: 500 });
  }
}
