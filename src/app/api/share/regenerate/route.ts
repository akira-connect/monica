import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { generateToken } from '@/lib/sharing/token';

/**
 * POST /api/share/regenerate - Regenerate the private share token.
 * Body: { generationId: string }
 * Returns: { token, url }
 *
 * Creates a brand-new private_share_token, invalidating the old private URL.
 * This is the user-initiated "regenerate" action - like rotating an API key.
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

    // Verify ownership
    const { data: existing } = await backend
      .from('generations')
      .select('id')
      .eq('id', generationId)
      .eq('owner_id', userId)
      .single();

    if (!existing) {
      return NextResponse.json(
        { error: 'Generation not found' },
        { status: 404 },
      );
    }

    // Generate a new token, retry once on collision
    let token = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      token = generateToken();

      const { error: updateError } = await backend
        .from('generations')
        .update({ private_share_token: token })
        .eq('id', generationId)
        .eq('owner_id', userId);

      if (!updateError) break;

      const pgCode = (updateError as { code?: string }).code;
      if (pgCode === '23505' && attempt === 0) {
        console.warn('[/api/share/regenerate] Token collision, retrying');
        continue;
      }

      console.error('[/api/share/regenerate] Update error:', updateError);
      return NextResponse.json(
        { error: 'Failed to regenerate share link' },
        { status: 500 },
      );
    }

    const origin = request.nextUrl.origin;
    return NextResponse.json({
      token,
      url: `${origin}/share/${token}`,
    });
  } catch (err) {
    console.error('[/api/share/regenerate] Error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
