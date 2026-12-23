import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';

/**
 * GET /api/profile/export
 *
 * GDPR/DSAR - exports all personal data for the authenticated user
 * as a downloadable JSON file. Uses the user's access token so RLS
 * scopes every query to owner_id = auth.uid().
 */
export async function GET() {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;
    const accessToken = session?.access_token;

    if (!userId || !accessToken) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const backend = createClientFromEnv({
      webTokenProvider: () => accessToken,
    });

    // Fetch all user data in parallel (RLS scopes to owner)
    const [profileRes, generationsRes, referencesRes] = await Promise.all([
      backend.from('profiles').select('*').eq('id', userId).single(),
      backend
        .from('generations')
        .select(
          'id, user_prompt, vibes, moods, purpose, platform, format, ratio, width, height, variation_mode, variation_index, llm_prompt, model, image_url, s3_key, favorite, notes, share_token, click_count, has_reference, task_id, status, error, prompt_input_tokens, prompt_output_tokens, caption_input_tokens, caption_output_tokens, deleted_at, created_at',
        )
        .order('created_at', { ascending: false }),
      backend
        .from('references')
        .select(
          'id, name, s3_key, content_type, size_bytes, source, created_at',
        )
        .order('created_at', { ascending: false }),
    ]);

    const profile = profileRes.data;
    const generations = generationsRes.data ?? [];
    const references = referencesRes.data ?? [];

    const exportData = {
      exported_at: new Date().toISOString(),
      account: {
        id: userId,
        name: profile?.name ?? '',
        email: profile?.email ?? '',
        avatar_url: profile?.avatar_url ?? '',
        plan: profile?.plan ?? 'free',
        created_at: profile?.created_at ?? '',
        updated_at: profile?.updated_at ?? '',
      },
      generations: generations.map((g: Record<string, unknown>) => ({
        id: g.id,
        user_prompt: g.user_prompt,
        vibes: g.vibes,
        moods: g.moods,
        purpose: g.purpose,
        platform: g.platform,
        format: g.format,
        ratio: g.ratio,
        width: g.width,
        height: g.height,
        variation_mode: g.variation_mode,
        variation_index: g.variation_index,
        llm_prompt: g.llm_prompt,
        model: g.model,
        image_url: g.image_url,
        s3_key: g.s3_key,
        favorite: g.favorite,
        notes: g.notes,
        share_token: g.share_token ? '[redacted]' : null,
        click_count: g.click_count,
        has_reference: g.has_reference,
        status: g.status,
        error: g.error,
        task_id: g.task_id,
        prompt_input_tokens: g.prompt_input_tokens,
        prompt_output_tokens: g.prompt_output_tokens,
        caption_input_tokens: g.caption_input_tokens,
        caption_output_tokens: g.caption_output_tokens,
        deleted_at: g.deleted_at,
        created_at: g.created_at,
      })),
      references: references.map((r: Record<string, unknown>) => ({
        id: r.id,
        name: r.name,
        s3_key: r.s3_key,
        content_type: r.content_type,
        size_bytes: r.size_bytes,
        source: r.source,
        created_at: r.created_at,
      })),
      summary: {
        total_generations: generations.length,
        total_references: references.length,
      },
    };

    const date = new Date().toISOString().slice(0, 10);
    const filename = `monica-data-export-${date}.json`;

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('[/api/profile/export] Error:', error);
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 },
    );
  }
}
