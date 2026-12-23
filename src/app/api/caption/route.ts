import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { buildCaption } from '@/lib/prompt-engineering/caption-builder';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { QUOTA } from '@/lib/credits/quota';
import { captionLimiter } from '@/lib/security/rate-limit';

/**
 * POST /api/caption
 * Body: { platform, format, vibes, moods, purpose, prompt?, generationId? }
 * Returns: { caption, inputTokens, outputTokens }
 *
 * If generationId is provided, saves caption token usage to the generation row.
 * Enforces generation quota - captions are blocked when at limit.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limit: prevent burst abuse (10 req/min per user)
    if (!captionLimiter.check(session.user.id)) {
      return NextResponse.json(
        {
          error: 'Too many requests. Please wait a moment.',
          code: 'RATE_LIMITED',
        },
        { status: 429, headers: { 'Retry-After': '60' } },
      );
    }

    // Quota gate: block captions when generation limit is reached
    const accessToken = session.access_token;
    if (accessToken) {
      try {
        const quotaBackend = createClientFromEnv({
          webTokenProvider: () => accessToken,
        });
        const { count } = await quotaBackend
          .from('generations')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'succeeded');
        if ((count ?? 0) >= QUOTA.MAX_GENERATIONS) {
          return NextResponse.json(
            {
              error: `Quota reached (${QUOTA.MAX_GENERATIONS}/${QUOTA.MAX_GENERATIONS}). Upgrade to generate more images and captions.`,
              code: 'QUOTA_EXCEEDED',
            },
            { status: 429 },
          );
        }
      } catch (err) {
        // Quota check failed - deny caption (fail closed).
        // With real cost behind each call (Bedrock), a DB hiccup
        // must not grant unlimited free captions.
        console.error('[/api/caption] Quota check failed, blocking:', err);
        return NextResponse.json(
          {
            error: 'Unable to verify quota. Please try again in a moment.',
            code: 'QUOTA_CHECK_FAILED',
          },
          { status: 503 },
        );
      }
    }

    const body = await request.json();
    const { platform, format, vibes, moods, purpose, prompt, generationId } =
      body as {
        platform: string;
        format: string;
        vibes: string[];
        moods: string[];
        purpose: string;
        prompt?: string;
        generationId?: string;
      };

    if (!platform || !vibes?.length || !moods?.length) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 },
      );
    }

    const result = await buildCaption({
      platform,
      format,
      vibes,
      moods,
      purpose,
      prompt,
    });

    // Save caption token usage to generation row if generationId provided
    if (generationId && session.access_token) {
      try {
        const backend = createClientFromEnv({
          webTokenProvider: () => session.access_token!,
        });
        await backend
          .from('generations')
          .update({
            caption_input_tokens: result.inputTokens,
            caption_output_tokens: result.outputTokens,
          })
          .eq('id', generationId);
      } catch {
        // Silent - token tracking is best-effort
      }
    }

    return NextResponse.json({
      caption: result.text,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });
  } catch (err) {
    console.error('[/api/caption] Error:', err);
    return NextResponse.json(
      { error: 'Failed to generate caption' },
      { status: 500 },
    );
  }
}
