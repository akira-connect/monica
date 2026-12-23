import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import {
  inputKey,
  getUploadUrl,
  getDownloadUrl,
  objectExists,
  deleteFromS3,
} from '@/lib/storage/aws-s3';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';

/**
 * References API - manage user-uploaded product photos.
 *
 * POST /api/references - Request a presigned upload URL + create DB row
 *   Body: { name, contentType, sizeBytes, source? }
 *   Returns: { id, uploadUrl, key }
 *
 * GET  /api/references - List all references for the signed-in user
 *   Returns: { items: [...] }
 *
 * DELETE /api/references?id=123 - Delete a reference (DB + S3)
 */

async function getAuthenticatedClient() {
  const session = await getServerSession();
  const userId = session?.user?.id;
  const accessToken = session?.access_token;

  if (!userId || !accessToken) return null;

  const backend = createClientFromEnv({
    webTokenProvider: () => accessToken,
  });

  return { backend, userId };
}

// ── POST: request upload URL ─────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient();
    if (!auth) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { name, contentType, sizeBytes, source } = (await request.json()) as {
      name: string;
      contentType: string;
      sizeBytes: number;
      source?: string;
    };

    if (!name || !contentType || !sizeBytes) {
      return NextResponse.json(
        { error: 'Missing name, contentType, or sizeBytes' },
        { status: 400 },
      );
    }

    // 20MB limit
    if (sizeBytes > 20 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File too large (max 20MB)' },
        { status: 413 },
      );
    }

    // Insert DB row first to get the reference ID
    const { data: row, error: dbError } = await auth.backend
      .from('references')
      .insert({
        owner_id: auth.userId,
        name,
        content_type: contentType,
        size_bytes: sizeBytes,
        source: source || 'upload',
        s3_key: '', // set after we know the key
      })
      .select('id')
      .single();

    if (dbError || !row?.id) {
      console.error('[/api/references] DB insert error:', dbError);
      return NextResponse.json(
        { error: 'Failed to create reference' },
        { status: 500 },
      );
    }

    // Build S3 key and get presigned upload URL
    const key = inputKey(auth.userId, row.id, name);
    const uploadUrl = await getUploadUrl(key, contentType);

    // Update DB with the final S3 key
    await auth.backend
      .from('references')
      .update({ s3_key: key })
      .eq('id', row.id);

    return NextResponse.json({ id: row.id, uploadUrl, key });
  } catch (error) {
    console.error('[/api/references] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

// ── GET: list references ─────────────────────────────────

export async function GET() {
  try {
    const auth = await getAuthenticatedClient();
    if (!auth) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { data, error: dbError } = await auth.backend
      .from('references')
      .select('*')
      .order('created_at', { ascending: false });

    if (dbError) {
      console.error('[/api/references] DB list error:', dbError);
      return NextResponse.json(
        { error: 'Failed to list references' },
        { status: 500 },
      );
    }

    // Add presigned download URLs for each reference
    const items = await Promise.all(
      (data || []).map(
        async (ref: {
          id: string;
          name: string;
          s3_key: string;
          content_type: string;
          size_bytes: number;
          source: string;
          created_at: string;
        }) => {
          let downloadUrl = '';
          if (ref.s3_key) {
            try {
              const exists = await objectExists(ref.s3_key);
              if (exists) {
                downloadUrl = await getDownloadUrl(ref.s3_key, 3600);
              }
            } catch {
              // S3 key might be stale
            }
          }
          return { ...ref, downloadUrl };
        },
      ),
    );

    return NextResponse.json({ items });
  } catch (error) {
    console.error('[/api/references] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

// ── DELETE: remove a reference ───────────────────────────

export async function DELETE(request: NextRequest) {
  try {
    const auth = await getAuthenticatedClient();
    if (!auth) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const id = request.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing id' }, { status: 400 });
    }

    // Fetch to get the S3 key (RLS ensures only owner can read)
    const { data: ref } = await auth.backend
      .from('references')
      .select('s3_key')
      .eq('id', id)
      .single();

    if (!ref) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    // Delete from S3
    if (ref.s3_key) {
      try {
        await deleteFromS3(ref.s3_key);
      } catch {
        // S3 delete failed - still remove from DB
      }
    }

    // Delete from DB (RLS ensures only owner can delete)
    await auth.backend.from('references').delete().eq('id', id);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[/api/references] Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
