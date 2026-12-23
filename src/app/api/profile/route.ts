import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { getDownloadUrl, deleteFromS3 } from '@/lib/storage/aws-s3';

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
      // Strip HTML tags and control characters for defense-in-depth,
      // then trim whitespace and limit to 100 chars.
      const noHtml = body.name.replace(/<[^>]*>/g, '');
      /* eslint-disable no-control-regex */
      const sanitized = noHtml
        .replace(/[\x00-\x1F\x7F]/g, '')
        .trim()
        .slice(0, 100);
      /* eslint-enable no-control-regex */
      if (sanitized.length > 0) updates.name = sanitized;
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
 * GDPR-compliant account deletion with tombstone snapshot and S3 cleanup.
 *
 * Phase 1:   Snapshot aggregate stats into admin_account_tombstones.
 *            Only platform-side numbers (generation counts, click totals,
 *            platform/vibe/mood breakdowns). No PII, no prompts, no images.
 *
 * Phase 1.5: Delete all S3 objects owned by this user (output images,
 *            reference uploads, profile photo). Best-effort - does not
 *            block account deletion if S3 is unreachable.
 *
 * Phase 2:   Delete the profile row. Generations and references cascade-delete
 *            via the FK on owner_id → auth.user(id) ON DELETE CASCADE.
 *            The tombstone table has NO FK, so it survives the cascade.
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
    // Also collect S3 keys for Phase 1.5 cleanup.
    const s3KeysToDelete: string[] = [];

    try {
      const { data: generations } = await backend
        .from('generations')
        .select(
          's3_key, platform, format, ratio, vibes, moods, purpose, favorite, share_token, click_count, created_at',
        )
        .eq('owner_id', userId);

      const { data: references } = await backend
        .from('references')
        .select('id, s3_key')
        .eq('owner_id', userId);

      // Fetch profile created_at for the tombstone (not from generations)
      const { data: profileRow } = await backend
        .from('profiles')
        .select('created_at')
        .eq('id', userId)
        .single();

      const items = (generations ?? []) as {
        s3_key: string;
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
        account_created_at: profileRow?.created_at ?? null,
      };

      await backend.from('admin_account_tombstones').insert({
        user_id: userId,
        stats,
      });

      // Collect S3 keys for Phase 1.5 cleanup
      for (const g of items) {
        if (g.s3_key) s3KeysToDelete.push(g.s3_key);
      }
      for (const r of (references ?? []) as { s3_key: string }[]) {
        if (r.s3_key) s3KeysToDelete.push(r.s3_key);
      }
    } catch (tombstoneErr) {
      // Tombstone is best-effort - don't block deletion on snapshot failure
      console.error('[/api/profile] Tombstone snapshot failed:', tombstoneErr);
    }

    // Phase 1.5: Delete all S3 objects owned by this user.
    // Best-effort - GDPR requires data deletion, but we don't block
    // account deletion if S3 is temporarily unreachable. The profile
    // photo uses a predictable key pattern so we always attempt it.
    //
    // S3 layout:
    //   output/{userId}/{generationId}.png   - generated images
    //   input/{userId}/{referenceId}/{name}  - reference uploads
    //   profile-photo/{userId}/avatar.{ext}  - profile photos
    try {
      // Add profile photo key from the actual DB record (avoids
      // guessing extensions). Fall back to common extensions if the
      // profile query failed in Phase 1.
      const { data: profileRow } = await backend
        .from('profiles')
        .select('avatar_url')
        .eq('id', userId)
        .single();

      if (profileRow?.avatar_url?.startsWith('profile-photo/')) {
        s3KeysToDelete.push(profileRow.avatar_url);
      } else {
        // Profile not found or avatar is an external URL - try common extensions
        for (const ext of ['png', 'jpg', 'webp']) {
          s3KeysToDelete.push(`profile-photo/${userId}/avatar.${ext}`);
        }
      }

      // Delete all collected keys in parallel (S3 DeleteObject is
      // idempotent - deleting a non-existent key is a no-op).
      const BATCH_SIZE = 20;
      for (let i = 0; i < s3KeysToDelete.length; i += BATCH_SIZE) {
        const batch = s3KeysToDelete.slice(i, i + BATCH_SIZE);
        await Promise.allSettled(batch.map((key) => deleteFromS3(key)));
      }

      console.warn(
        `[/api/profile] Deleted ${s3KeysToDelete.length} S3 objects for user ${userId}`,
      );
    } catch (s3Err) {
      // S3 cleanup is best-effort - don't block account deletion
      console.error('[/api/profile] S3 cleanup failed:', s3Err);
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
