import { NextRequest, NextResponse } from 'next/server';
import { copyUrlToS3, outputKey, getDownloadUrl } from '@/lib/storage/aws-s3';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';

/**
 * @deprecated Use /api/generate/poll?id=<generation_uuid> instead.
 *
 * Legacy Phase 3: Save a generated image to DB + S3.
 * Kept for backward compatibility with any in-flight requests.
 * New code uses /api/generate/poll which handles both status check
 * and saving in a single call.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;
    const accessToken = session?.access_token;

    const body = await request.json();
    const {
      imageUrl,
      prompt: userPrompt,
      llmPrompt,
      vibes,
      moods,
      purpose,
      platform,
      format,
      ratio,
      width,
      height,
      model,
      variationMode,
      variationIndex,
      hasReference,
      promptInputTokens,
      promptOutputTokens,
    } = body as {
      imageUrl: string;
      prompt: string;
      llmPrompt: string;
      vibes: string[];
      moods: string[];
      purpose: string;
      platform: string;
      format: string;
      ratio: string;
      width: number;
      height: number;
      model: string;
      variationMode: string;
      variationIndex: number;
      hasReference?: boolean;
      promptInputTokens?: number;
      promptOutputTokens?: number;
    };

    if (!imageUrl) {
      return NextResponse.json({ error: 'Missing imageUrl' }, { status: 400 });
    }

    // No auth - return the Runway CDN URL as-is (anonymous/self-hosted mode)
    if (!userId || !accessToken) {
      console.log('[/api/generate/save] No session - skipping DB+S3 save');
      return NextResponse.json({ url: imageUrl });
    }

    console.log('[/api/generate/save] Saving for user:', userId);

    // Create a client that carries the user's JWT so it runs as `authenticated`
    // (the shared getBackend() singleton runs as `anon` and can't write to RLS tables)
    const backend = createClientFromEnv({
      webTokenProvider: () => accessToken,
    });

    // Insert to DB
    const { data: row, error: dbError } = await backend
      .from('generations')
      .insert({
        owner_id: userId,
        user_prompt: userPrompt || '',
        vibes: vibes || [],
        moods: moods || [],
        purpose: purpose || '',
        platform: platform || '',
        format: format || '',
        ratio: ratio || '',
        width: width || 0,
        height: height || 0,
        variation_mode: variationMode || 'product',
        variation_index: variationIndex ?? 0,
        has_reference: !!hasReference,
        prompt_input_tokens: promptInputTokens ?? 0,
        prompt_output_tokens: promptOutputTokens ?? 0,
        llm_prompt: llmPrompt || '',
        model: model || 'nano_banana_3',
        image_url: imageUrl,
        s3_key: '',
      })
      .select('id')
      .single();

    if (dbError || !row?.id) {
      console.error('[/api/generate/save] DB insert error:', dbError);
      // Still return the Runway URL so the user sees the image
      return NextResponse.json({ url: imageUrl });
    }

    // Copy from Runway CDN to S3
    let finalUrl = imageUrl;
    const key = outputKey(userId, row.id);
    try {
      await copyUrlToS3(imageUrl, key);
      await backend
        .from('generations')
        .update({ s3_key: key })
        .eq('id', row.id);
      finalUrl = await getDownloadUrl(key);
    } catch {
      // S3 copy failed - keep the Runway CDN URL
    }

    return NextResponse.json({ id: row.id, url: finalUrl });
  } catch (error) {
    console.error('[/api/generate/save] Error:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to save generation';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
