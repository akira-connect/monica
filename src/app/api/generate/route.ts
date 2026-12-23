import { NextRequest, NextResponse } from 'next/server';
import {
  buildImagePrompt,
  type PromptInput,
} from '@/lib/prompt-engineering/prompt-builder';
import { createImageTask } from '@/lib/generative-media/runway';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { QUOTA } from '@/lib/credits/quota';
import { generateLimiter } from '@/lib/security/rate-limit';
import { enqueueGeneration } from '@/lib/queue/sqs';

export const maxDuration = 60;

/**
 * Phase 1 of fire-and-poll: build LLM prompts + kick off Runway tasks.
 * Immediately persists each task as a `generations` row with status='pending'
 * and the Runway task_id. Returns generation IDs so the client can poll
 * /api/generate/poll?id=xxx for each - if the user navigates away and comes
 * back, pending rows are resumed automatically.
 *
 * Requires authentication - burns Bedrock + Runway credits.
 * Enforces per-user generation quota.
 */
export async function POST(request: NextRequest) {
  try {
    // Auth gate: prevent unauthenticated credit burn
    const session = await getServerSession();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Sign in to generate images' },
        { status: 401 },
      );
    }

    // Rate limit: prevent burst abuse (5 req/min per user)
    if (!generateLimiter.check(session.user.id)) {
      return NextResponse.json(
        {
          error:
            'Too many requests. Please wait a moment before generating again.',
          code: 'RATE_LIMITED',
        },
        { status: 429, headers: { 'Retry-After': '60' } },
      );
    }

    // Quota gate: count generations with status='succeeded'
    const accessToken = session.access_token;
    if (accessToken) {
      try {
        const backend = createClientFromEnv({
          webTokenProvider: () => accessToken,
        });
        const { count } = await backend
          .from('generations')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'succeeded');
        if ((count ?? 0) >= QUOTA.MAX_GENERATIONS) {
          return NextResponse.json(
            {
              error: `Generation quota reached (${QUOTA.MAX_GENERATIONS}/${QUOTA.MAX_GENERATIONS}). Free tier allows ${QUOTA.MAX_GENERATIONS} images.`,
              code: 'QUOTA_EXCEEDED',
            },
            { status: 429 },
          );
        }
      } catch (err) {
        // Quota check failed - deny generation (fail closed).
        // With real cost behind each call (Bedrock + Runway), a DB hiccup
        // must not grant unlimited free generations.
        console.error('[/api/generate] Quota check failed, blocking:', err);
        return NextResponse.json(
          {
            error: 'Unable to verify quota. Please try again in a moment.',
            code: 'QUOTA_CHECK_FAILED',
          },
          { status: 503 },
        );
      }
    }

    const body = (await request.json()) as PromptInput & {
      variations?: number;
      variationMode?: string;
      imageDataUrl?: string;
    };

    const {
      prompt,
      vibes,
      moods,
      purpose,
      platform,
      format,
      ratio,
      width,
      height,
      hasImage,
      imageDataUrl,
      variations = 1,
      variationMode = 'product',
    } = body;

    if (
      !vibes?.length ||
      !moods?.length ||
      !purpose ||
      !platform ||
      !format ||
      !ratio ||
      !width ||
      !height
    ) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: vibes, moods, purpose, platform, format, ratio, width, height',
        },
        { status: 400 },
      );
    }

    // Body size gate: reject oversized image data URLs.
    // Client limits uploads to 5 MB (≈6.7 MB as base64). We allow 10 MB
    // as a generous server-side safety net to prevent OOM and serverless
    // body-size errors from malicious or buggy callers.
    // Note: .length counts UTF-16 code units, which equals bytes for
    // ASCII-only base64 data URLs.
    const MAX_IMAGE_DATA_URL_LENGTH = 10 * 1024 * 1024; // 10 MB
    if (imageDataUrl && imageDataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
      return NextResponse.json(
        { error: 'Image too large. Maximum upload size is 5 MB.' },
        { status: 413 },
      );
    }

    const count = Math.min(variations, 4);

    // Step 1: Nova 2 Lite builds optimized prompts (parallel for speed)
    const promptResults = await Promise.all(
      Array.from({ length: count }, (_, i) =>
        buildImagePrompt({
          prompt,
          vibes,
          moods,
          purpose,
          platform,
          format,
          ratio,
          width,
          height,
          hasImage: hasImage ?? false,
          variationIndex: i,
          totalVariations: count,
          variationMode: variationMode as 'product' | 'explore',
        }),
      ),
    );

    // Extract prompt texts for Runway and token usage for client
    const prompts = promptResults.map((r) => r.text);
    const promptTokens = promptResults.map((r) => ({
      input: r.inputTokens,
      output: r.outputTokens,
    }));

    // Step 2: Kick off Runway tasks + persist to DB immediately (parallel)
    // Each task gets a `generations` row with status='pending' so the client
    // can resume polling even after navigating away.
    const generations: {
      id: string;
      taskId: string;
      index: number;
      model: string;
    }[] = [];
    const errors: string[] = [];

    // Need an authenticated client to INSERT rows with RLS
    const backend = accessToken
      ? createClientFromEnv({ webTokenProvider: () => accessToken })
      : null;

    await Promise.all(
      prompts.map(async (p, i) => {
        try {
          const { taskId, model } = await createImageTask({
            prompt: p,
            ratio,
            referenceImageUrl: imageDataUrl,
          });

          // Persist immediately - the task is now recoverable
          if (backend) {
            const { data: row } = await backend
              .from('generations')
              .insert({
                owner_id: session.user.id,
                task_id: taskId,
                status: 'pending',
                claimed_at: null,
                attempts: 0,
                error: '',
                user_prompt: prompt?.trim() || '',
                llm_prompt: p,
                vibes: vibes || [],
                moods: moods || [],
                purpose: purpose || '',
                platform: platform || '',
                format: format || '',
                ratio: ratio || '',
                width: width || 0,
                height: height || 0,
                variation_mode: variationMode || 'product',
                variation_index: i,
                has_reference: !!(hasImage && imageDataUrl),
                prompt_input_tokens: promptTokens[i]?.input ?? 0,
                prompt_output_tokens: promptTokens[i]?.output ?? 0,
                model,
                s3_key: '',
                image_url: '',
              })
              .select('id')
              .single();

            generations.push({
              id: row?.id ?? '',
              taskId,
              index: i,
              model,
            });

            // Enqueue to SQS for server-side processing (best-effort).
            // If SQS isn't configured, client polling + cron handle it.
            if (row?.id) {
              enqueueGeneration({
                generationId: row.id,
                userId: session.user.id,
              });
            }
          } else {
            // No auth - return taskId only (legacy behaviour, no recovery)
            generations.push({ id: '', taskId, index: i, model });
          }
        } catch (err) {
          errors.push(
            err instanceof Error ? err.message : 'Task creation failed',
          );
        }
      }),
    );

    return NextResponse.json({
      prompts,
      promptTokens,
      generations,
      errors: errors.length > 0 ? errors : undefined,
      mode: hasImage ? 'image-to-image' : 'text-to-image',
      target: { platform, format, ratio, width, height },
    });
  } catch (error) {
    console.error('[/api/generate] Error:', error);
    const message =
      error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
