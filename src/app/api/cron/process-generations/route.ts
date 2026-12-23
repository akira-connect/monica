import { NextRequest, NextResponse } from 'next/server';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { processAllPending } from '@/lib/generation/worker';
import { timingSafeEqual } from 'crypto';

/**
 * Cron safety net - sweeps all pending/stale generations.
 *
 * This is advancement path #3 (cron pattern):
 *   1. Inline: /api/generate tries to process immediately
 *   2. Client: /api/generate/poll advances on each poll
 *   3. Cron:   THIS ENDPOINT sweeps everything that fell through
 *
 * Triggered by:
 *   - EventBridge Scheduler (every 1 minute in production)
 *   - Amplify cron config
 *   - Manual: curl -H "Authorization: Bearer $CRON_SECRET" /api/cron/process-generations
 *
 * Protected by CRON_SECRET via Bearer header only.
 * Query string auth is intentionally NOT supported - secrets in URLs
 * leak into HTTP access logs, CDN logs, and browser history.
 * Uses anon/service-level client (no user session) so it can
 * process rows for ALL users. RLS is bypassed for cron operations.
 *
 * NOTE: For RLS bypass, this endpoint uses createClientFromEnv()
 * without a user token. The DB migration should grant the anon role
 * SELECT/UPDATE on the status/claimed_at/attempts columns, OR you
 * should configure this with a service-role token.
 */
export async function GET(request: NextRequest) {
  // Auth: require CRON_SECRET via Bearer header only.
  // Query string auth is NOT supported - secrets in URLs leak into logs.
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.replace('Bearer ', '');

  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json(
      { error: 'CRON_SECRET not configured' },
      { status: 500 },
    );
  }

  if (
    !bearerToken ||
    bearerToken.length !== cronSecret.length ||
    !timingSafeEqual(Buffer.from(bearerToken), Buffer.from(cronSecret))
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Use anon client - cron processes generations for all users.
    // For production, use a service-role client that bypasses RLS.
    const backend = createClientFromEnv();

    const stats = await processAllPending(backend);

    console.warn(
      `[cron] Processed ${stats.processed} generations: ${stats.succeeded} succeeded, ${stats.failed} failed`,
    );

    return NextResponse.json({
      ok: true,
      ...stats,
    });
  } catch (error) {
    console.error('[cron] Error:', error);
    return NextResponse.json(
      { error: 'Cron processing failed' },
      { status: 500 },
    );
  }
}

// Also support POST (some schedulers prefer POST)
export { GET as POST };
