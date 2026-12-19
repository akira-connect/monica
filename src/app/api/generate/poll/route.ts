import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import {
  advanceGeneration,
  STALE_CLAIM_MS,
  type GenerationRow,
} from '@/lib/generation/worker';

const GEN_COLUMNS =
  'id, task_id, status, owner_id, claimed_at, attempts, created_at, s3_key, image_url';

/**
 * Poll-and-advance endpoint (advancement path #2).
 *
 * GET /api/generate/poll?id=<generation_uuid>
 *
 * On every poll, this endpoint also tries to advance the generation
 * This means:
 *   - If the user stays on the page, their polls advance the task
 *   - If the user navigates away, the cron picks it up
 *   - If another worker has a valid lease, we just check status
 */
export async function GET(request: NextRequest) {
  const session = await getServerSession();
  if (!session?.user?.id || !session.access_token) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json(
      { error: 'Missing generation id' },
      { status: 400 },
    );
  }

  const backend = createClientFromEnv({
    webTokenProvider: () => session.access_token!,
  });

  // Read the generation row (RLS ensures ownership)
  const { data: gen, error: dbError } = await backend
    .from('generations')
    .select(GEN_COLUMNS)
    .eq('id', id)
    .single();

  if (dbError || !gen) {
    return NextResponse.json(
      { error: 'Generation not found' },
      { status: 404 },
    );
  }

  const row = gen as GenerationRow;

  // Already terminal - return immediately
  if (row.status === 'succeeded' || row.status === '') {
    const url = row.s3_key
      ? `/api/image?key=${encodeURIComponent(row.s3_key)}`
      : row.image_url;
    return NextResponse.json({ status: 'succeeded', url });
  }
  if (row.status === 'failed') {
    return NextResponse.json({
      status: 'failed',
      error: row.image_url || 'Generation failed',
    });
  }
  if (row.status === 'cancelled') {
    return NextResponse.json({ status: 'cancelled' });
  }

  // Check if another worker has a valid (non-stale) lease
  const hasValidLease =
    row.status === 'processing' &&
    row.claimed_at &&
    new Date(row.claimed_at).getTime() > Date.now() - STALE_CLAIM_MS;

  if (hasValidLease) {
    // Another worker is processing - just report status without advancing
    return NextResponse.json({ status: 'pending', progress: undefined });
  }

  // No valid lease - this poll becomes the worker (claim + advance)
  const now = new Date().toISOString();
  await backend
    .from('generations')
    .update({
      status: 'processing',
      claimed_at: now,
    })
    .eq('id', id);

  const result = await advanceGeneration(backend, {
    ...row,
    status: 'processing',
    claimed_at: now,
  });

  return NextResponse.json(result);
}
