import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { generateToken } from '@/lib/sharing/token';

/**
 * POST /api/share - Ensure a private share token exists and return it.
 * Body: { generationId: string }
 * Returns: { token, url }
 *
 * If the generation already has a private_share_token, returns the existing one
 * (idempotent). The private token is independent of the public link's lock/unlock
 * state (share_token). It only changes when the user explicitly regenerates it.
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

    // Check if already has a private share token (filtered by owner for safety)
    const { data: existing } = await backend
      .from('generations')
      .select('id, private_share_token')
      .eq('id', generationId)
      .eq('owner_id', userId)
      .single();

    if (!existing) {
      return NextResponse.json(
        { error: 'Generation not found' },
        { status: 404 },
      );
    }

    if (existing.private_share_token) {
      const origin = request.nextUrl.origin;
      return NextResponse.json({
        token: existing.private_share_token,
        url: `${origin}/share/${existing.private_share_token}`,
      });
    }

    // Generate a new private share token.
    // Retry once on the astronomically unlikely unique constraint collision.
    let token = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      token = generateToken();

      const { error: updateError } = await backend
        .from('generations')
        .update({ private_share_token: token })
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
 * DELETE /api/share - Lock the public link (remove share_token).
 * Body: { generationId: string }
 *
 * Only affects the public link (/api/image/{id}). The private link
 * (/share/{token}) is unaffected - it uses private_share_token.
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

/**
 * PUT /api/share - Unlock the public link (set share_token).
 * Body: { generationId: string }
 * Returns: { token: string }
 *
 * Creates a share_token if none exists, or returns the existing one.
 * Only affects the public link (/api/image/{id}). The private link is unaffected.
 */
export async function PUT(request: NextRequest) {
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

    // Check current state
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

    // Already unlocked
    if (existing.share_token) {
      return NextResponse.json({ token: existing.share_token });
    }

    // Generate share_token for public link
    let token = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      token = generateToken();

      const { error: updateError } = await backend
        .from('generations')
        .update({ share_token: token })
        .eq('id', generationId)
        .eq('owner_id', userId);

      if (!updateError) break;

      const pgCode = (updateError as { code?: string }).code;
      if (pgCode === '23505' && attempt === 0) {
        console.warn('[/api/share] Token collision (PUT), retrying');
        continue;
      }

      console.error('[/api/share] PUT error:', updateError);
      return NextResponse.json({ error: 'Failed to unlock' }, { status: 500 });
    }

    return NextResponse.json({ token });
  } catch (err) {
    console.error('[/api/share] PUT error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
