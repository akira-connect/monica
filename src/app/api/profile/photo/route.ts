import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { profilePhotoKey, getUploadUrl } from '@/lib/storage/aws-s3';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const EXT_MAP: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

/**
 * POST /api/profile/photo
 * Body: { contentType: string }
 * Returns: { uploadUrl, downloadUrl, s3Key }
 *
 * Generates a presigned PUT URL so the browser can upload directly to S3
 * under profile-photo/{userId}/avatar.{ext}
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const contentType = String(body.contentType || '').trim();

    if (!ALLOWED_TYPES.includes(contentType)) {
      return NextResponse.json(
        { error: 'Invalid file type. Use PNG, JPEG, or WebP.' },
        { status: 400 },
      );
    }

    const ext = EXT_MAP[contentType] || 'png';
    const key = profilePhotoKey(userId, ext);

    const uploadUrl = await getUploadUrl(key, contentType, 600);

    return NextResponse.json({ uploadUrl, s3Key: key });
  } catch (err) {
    console.error('[/api/profile/photo] Error:', err);
    return NextResponse.json(
      { error: 'Failed to generate upload URL' },
      { status: 500 },
    );
  }
}
