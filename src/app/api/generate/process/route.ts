import { NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { processAllPending } from '@/lib/generation/worker';

/**
 * Queue kicker endpoint (Sherin's GenerationQueueKicker pattern).
 *
 * POST /api/generate/process
 *
 * Called by the client every 10s while a generation is active.
 * Ensures the server-side worker keeps running even if:
 *   - The inline processing in /api/generate didn't finish
 *   - The cron hasn't fired yet
 *   - A worker crashed and the lease expired
 *
 * Unlike the cron, this runs with the user's auth token, so it only
 * processes rows visible to the user via RLS.
 */
export async function POST() {
  const session = await getServerSession();
  if (!session?.user?.id || !session.access_token) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const backend = createClientFromEnv({
      webTokenProvider: () => session.access_token!,
    });

    const stats = await processAllPending(backend);

    return NextResponse.json({ ok: true, ...stats });
  } catch (error) {
    console.error('[queue-kicker] Error:', error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
