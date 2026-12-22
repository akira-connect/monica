import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import crypto from 'crypto';

/**
 * POST /api/share - Generate a share token for a generation.
 * Body: { generationId: string }
 * Returns: { token, url }
 *
 * If the generation already has a share_token, returns the existing one.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;
    const accessToken = session?.access_token;

    if (!userId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const generationId = String(body.generationId || '').trim();
    if (!generationId) {
      return NextResponse.json(
        { error: 'Invalid generationId' },
        { status: 400 },
      );
    }

    const backend = createClientFromEnv({
      webTokenProvider: () => accessToken,
    });

    // Check if already has a share token (filtered by owner for safety)
    const { data: existing } = await backend
      .from('generations')
      .select('id, share_token')
      .eq('id', generationId)
      .eq('owner_id', userId)
      .single();

    if (!existing) {
      return NextResponse.json(
        { error: 'Generation not found' },
        { status: 404 },
      );
    }

    if (existing.share_token) {
      const origin = request.nextUrl.origin;
      return NextResponse.json({
        token: existing.share_token,
        url: `${origin}/share/${existing.share_token}`,
      });
    }

    // Generate a URL-safe token (22 chars, ~128 bits of entropy).
    // Retry once on the astronomically unlikely unique constraint collision.
    let token = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      token = crypto.randomBytes(16).toString('base64url');

      const { error: updateError } = await backend
        .from('generations')
        .update({ share_token: token })
        .eq('id', generationId)
        .eq('owner_id', userId);

      if (!updateError) break; // success

      // Check if it's a unique violation (Postgres error code 23505)
      const pgCode = (updateError as { code?: string }).code;
      if (pgCode === '23505' && attempt === 0) {
        console.warn('[/api/share] Token collision, retrying');
        continue;
      }

      console.error('[/api/share] Update error:', updateError);
      return NextResponse.json(
        { error: 'Failed to create share link' },
        { status: 500 },
      );
    }

    const origin = request.nextUrl.origin;
    return NextResponse.json({
      token,
      url: `${origin}/share/${token}`,
    });
  } catch (err) {
    console.error('[/api/share] Error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/share - Remove share token (make private again).
 * Body: { generationId: string }
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;
    const accessToken = session?.access_token;

    if (!userId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const generationId = String(body.generationId || '').trim();
    if (!generationId) {
      return NextResponse.json(
        { error: 'Invalid generationId' },
        { status: 400 },
      );
    }

    const backend = createClientFromEnv({
      webTokenProvider: () => accessToken,
    });

    await backend
      .from('generations')
      .update({ share_token: null })
      .eq('id', generationId)
      .eq('owner_id', userId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[/api/share] Delete error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
