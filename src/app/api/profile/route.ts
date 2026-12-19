import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { getDownloadUrl } from '@/lib/storage/aws-s3';

/**
 * PATCH /api/profile
 * Body: { name?: string, avatarUrl?: string }
 * Updates the user's profile row.
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;
    const accessToken = session?.access_token;

    if (!userId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const updates: Record<string, string> = {};

    if (typeof body.name === 'string') {
      const trimmed = body.name.trim().slice(0, 100);
      if (trimmed.length > 0) updates.name = trimmed;
    }
    if (typeof body.avatarUrl === 'string') {
      const val = body.avatarUrl.trim();
      // Only accept S3 keys under profile-photo/ - never arbitrary URLs
      if (val && !val.startsWith('profile-photo/')) {
        return NextResponse.json(
          { error: 'Invalid avatar URL' },
          { status: 400 },
        );
      }
      updates.avatar_url = val;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 },
      );
    }

    updates.updated_at = new Date().toISOString();

    const backend = createClientFromEnv({
      webTokenProvider: () => accessToken,
    });

    const { error } = await backend.from('profiles').upsert(
      {
        id: userId,
        email: session.user?.email ?? '',
        ...updates,
      },
      { onConflict: 'id' },
    );

    if (error) {
      console.error('[/api/profile] Upsert error:', error);
      return NextResponse.json(
        { error: 'Failed to update profile' },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[/api/profile] Error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

/**
 * GET /api/profile
 * Returns the current user's profile data from the profiles table.
 */
export async function GET() {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;
    const accessToken = session?.access_token;

    if (!userId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const backend = createClientFromEnv({
      webTokenProvider: () => accessToken,
    });

    const { data, error } = await backend
      .from('profiles')
      .select('id, name, email, avatar_url, plan, created_at')
      .eq('id', userId)
      .single();

    if (error || !data) {
      // Profile doesn't exist yet - return defaults from session
      return NextResponse.json({
        id: userId,
        name: session.user?.name ?? '',
        email: session.user?.email ?? '',
        avatar_url: session.user?.image ?? '',
        plan: 'free',
        created_at: null,
      });
    }

    // Resolve S3 key to a fresh presigned URL
    let avatarUrl = data.avatar_url || session.user?.image || '';
    if (avatarUrl.startsWith('profile-photo/')) {
      try {
        avatarUrl = await getDownloadUrl(avatarUrl, 86400);
      } catch {
        avatarUrl = session.user?.image || '';
      }
    }

    return NextResponse.json({ ...data, avatar_url: avatarUrl });
  } catch (err) {
    console.error('[/api/profile] GET error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/profile
 *
 * GDPR-compliant account deletion with tombstone snapshot.
 *
 * Phase 1: Snapshot aggregate stats into admin_account_tombstones.
 *          Only platform-side numbers (generation counts, click totals,
 *          platform/vibe/mood breakdowns). No PII, no prompts, no images.
 *
 * Phase 2: Delete the profile row. Generations and references cascade-delete
 *          via the FK on owner_id → auth.user(id) ON DELETE CASCADE.
 *          The tombstone table has NO FK, so it survives the cascade.
 */
export async function DELETE() {
  try {
    const session = await getServerSession();
    const userId = session?.user?.id;
    const accessToken = session?.access_token;

    if (!userId || !accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const backend = createClientFromEnv({
      webTokenProvider: () => accessToken,
    });

    // Phase 1: Snapshot aggregate stats before cascade wipes data
    try {
      const { data: generations } = await backend
        .from('generations')
        .select(
          'platform, format, ratio, vibes, moods, purpose, favorite, share_token, click_count, created_at',
        )
        .eq('owner_id', userId);

      const { data: references } = await backend
        .from('references')
        .select('id')
        .eq('owner_id', userId);

      const items = (generations ?? []) as {
        platform: string;
        format: string;
        ratio: string;
        vibes: string[];
        moods: string[];
        purpose: string;
        favorite: boolean;
        share_token: string | null;
        click_count: number;
        created_at: string;
      }[];

      // Aggregate - numbers only, no PII
      const platformBreakdown: Record<string, number> = {};
      const vibeBreakdown: Record<string, number> = {};
      const moodBreakdown: Record<string, number> = {};
      const purposeBreakdown: Record<string, number> = {};
      let totalFavorites = 0;
      let totalShared = 0;
      let totalClicks = 0;

      for (const g of items) {
        // Platform
        const p = g.platform || 'unknown';
        platformBreakdown[p] = (platformBreakdown[p] || 0) + 1;
        // Vibes
        for (const v of g.vibes || []) {
          vibeBreakdown[v] = (vibeBreakdown[v] || 0) + 1;
        }
        // Moods
        for (const m of g.moods || []) {
          moodBreakdown[m] = (moodBreakdown[m] || 0) + 1;
        }
        // Purpose
        if (g.purpose) {
          purposeBreakdown[g.purpose] = (purposeBreakdown[g.purpose] || 0) + 1;
        }
        if (g.favorite) totalFavorites++;
        if (g.share_token) totalShared++;
        totalClicks += g.click_count || 0;
      }

      const stats = {
        total_generations: items.length,
        total_favorites: totalFavorites,
        total_shared: totalShared,
        total_clicks: totalClicks,
        total_references: (references ?? []).length,
        by_platform: platformBreakdown,
        by_vibe: vibeBreakdown,
        by_mood: moodBreakdown,
        by_purpose: purposeBreakdown,
        account_created_at:
          items.length > 0 ? items[items.length - 1].created_at : null,
      };

      await backend.from('admin_account_tombstones').insert({
        user_id: userId,
        stats,
      });
    } catch (tombstoneErr) {
      // Tombstone is best-effort - don't block deletion on snapshot failure
      console.error('[/api/profile] Tombstone snapshot failed:', tombstoneErr);
    }

    // Phase 2: Delete profile (generations + references cascade via FK)
    await backend.from('profiles').delete().eq('id', userId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[/api/profile] DELETE error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
