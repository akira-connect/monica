import { NextRequest, NextResponse } from 'next/server';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import {
  advanceGeneration,
  claimRow,
  STALE_CLAIM_MS,
  type GenerationRow,
} from '@/lib/generation/worker';
import { timingSafeEqual } from 'crypto';

const GEN_COLUMNS =
  'id, task_id, status, owner_id, claimed_at, attempts, created_at, s3_key, image_url, error';

/**
 * SQS consumer endpoint - processes generation messages from the queue.
 *
 * POST /api/queue/process-generation
 * Body: { generationId, userId }
 *
 * Called by:
 *   - AWS Lambda SQS trigger (production)
 *   - EventBridge Pipes (alternative)
 *   - Direct POST for testing
 *
 * Protected by CRON_SECRET (same secret used by the cron endpoint).
 * Uses anon/service client since it processes on behalf of users.
 */
export async function POST(request: NextRequest) {
  // Auth check
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.replace('Bearer ', '');
  const cronSecret = process.env.CRON_SECRET;

  if (
    !cronSecret ||
    !bearerToken ||
    bearerToken.length !== cronSecret.length ||
    !timingSafeEqual(Buffer.from(bearerToken), Buffer.from(cronSecret))
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { generationId } = body as { generationId: string };

    if (!generationId) {
      return NextResponse.json(
        { error: 'Missing generationId' },
        { status: 400 },
      );
    }

    const backend = createClientFromEnv();

    // Read the generation row
    const { data: gen, error: dbError } = await backend
      .from('generations')
      .select(GEN_COLUMNS)
      .eq('id', generationId)
      .single();

    if (dbError || !gen) {
      return NextResponse.json(
        { error: 'Generation not found' },
        { status: 404 },
      );
    }

    const row = gen as GenerationRow;

    // Skip if already terminal (legacy rows with status='' are also terminal)
    if (['succeeded', 'failed', 'cancelled'].includes(row.status)) {
      return NextResponse.json({ status: row.status, skipped: true });
    }
    if (row.status === '' && (row.s3_key || row.image_url)) {
      return NextResponse.json({ status: 'succeeded', skipped: true });
    }

    // CAS claim - skip if another worker already claimed it.
    const now = new Date().toISOString();
    const staleThreshold = new Date(Date.now() - STALE_CLAIM_MS).toISOString();
    const claimed = await claimRow(backend, generationId, now, staleThreshold);
    if (!claimed) {
      return NextResponse.json({ status: row.status, skipped: true });
    }

    const result = await advanceGeneration(backend, {
      ...row,
      status: 'processing',
      claimed_at: now,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[sqs-consumer] Error:', error);
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 });
  }
}
