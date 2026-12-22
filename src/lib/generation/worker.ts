/**
 * Generation Worker - Server-side state machine for Runway task processing.
 *
 * Extracted into a shared module so it can be called from THREE paths:
 *   1. Inline:  POST /api/generate → advanceGeneration() (opportunistic)
 *   2. Client:  GET /api/generate/poll → advanceGeneration() (every 3s)
 *   3. Cron:    GET /api/cron/process-generations → processAllPending()
 *
 * Design:
 *   • Leased claims: claimed_at timestamp prevents duplicate workers
 *   • CAS transitions: UPDATE ... WHERE id guards state
 *   • Retry budget: max 3 attempts before permanent failure
 *   • Stale recovery: lease expires after 2 min, cron reclaims
 *   • Transient tolerance: network errors don't burn attempts
 */

import { getTaskStatus } from '@/lib/generative-media/runway';
import { copyUrlToS3, outputKey } from '@/lib/storage/aws-s3';

// ── Constants ────────────────────────────────────────────────

/** Max processing attempts before permanent failure */
export const MAX_ATTEMPTS = 3;

/** Lease duration - if claimed_at is older, the row is reclaimable */
export const STALE_CLAIM_MS = 2 * 60 * 1000; // 2 minutes

/** Absolute generation timeout */
export const GENERATION_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

/** How many rows the cron processes per invocation */
export const CRON_BATCH_SIZE = 10;

// ── Types ────────────────────────────────────────────────────

export interface GenerationRow {
  id: string;
  task_id: string;
  status: string;
  owner_id: string;
  claimed_at: string | null;
  attempts: number;
  created_at: string;
  s3_key: string;
  image_url: string;
  error: string;
}

export interface ProcessResult {
  status: 'succeeded' | 'failed' | 'cancelled' | 'pending' | 'skipped';
  url?: string;
  error?: string;
  progress?: number;
}

// Amplify Gen 3 client follows Supabase-style API - use `any` since
// the client types aren't publicly exported for generic consumption.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Backend = any;

// ── Core Processing ──────────────────────────────────────────

/**
 * Advance a single generation: poll Runway → save to S3 → update DB.
 *
 * Idempotent: re-processing a succeeded row returns the cached result.
 * Called from the poll endpoint, inline after /api/generate, and cron.
 */
export async function advanceGeneration(
  backend: Backend,
  gen: GenerationRow,
): Promise<ProcessResult> {
  // Already terminal - return cached result
  if (gen.status === 'succeeded') {
    const url = gen.s3_key
      ? `/api/image?key=${encodeURIComponent(gen.s3_key)}`
      : gen.image_url;
    return { status: 'succeeded', url };
  }

  // Legacy rows (pre-migration, status='') - only treat as succeeded
  // if they actually have image data. Otherwise mark as failed in DB
  // to prevent repeated re-processing by cron.
  if (gen.status === '') {
    if (gen.s3_key || gen.image_url) {
      const url = gen.s3_key
        ? `/api/image?key=${encodeURIComponent(gen.s3_key)}`
        : gen.image_url;
      return { status: 'succeeded', url };
    }
    // Legacy row with no image data - mark as permanently failed in DB
    await updateRow(backend, gen.id, {
      status: 'failed',
      error: 'Legacy generation with no image data',
    });
    return { status: 'failed', error: 'Legacy generation with no image data' };
  }
  if (gen.status === 'failed') {
    return { status: 'failed', error: 'Generation failed' };
  }
  if (gen.status === 'cancelled') {
    return { status: 'cancelled' };
  }

  // Check absolute timeout
  const age = Date.now() - new Date(gen.created_at).getTime();
  if (age > GENERATION_TIMEOUT_MS) {
    await updateRow(backend, gen.id, {
      status: 'failed',
      error: 'Generation timed out (>10 min)',
      claimed_at: null,
    });
    return { status: 'failed', error: 'Generation timed out' };
  }

  // Check retry budget
  if (gen.attempts >= MAX_ATTEMPTS) {
    await updateRow(backend, gen.id, {
      status: 'failed',
      error: `Exceeded ${MAX_ATTEMPTS} processing attempts`,
      claimed_at: null,
    });
    return { status: 'failed', error: 'Too many failed attempts' };
  }

  if (!gen.task_id) {
    await updateRow(backend, gen.id, {
      status: 'failed',
      error: 'No task_id on generation row',
      claimed_at: null,
    });
    return { status: 'failed', error: 'Missing task ID' };
  }

  // ── Increment attempts NOW (before Runway call) ───────────
  // This ensures that if the worker crashes mid-poll, the next
  // pickup sees the correct count. Callers (cron, SQS, poll) must
  // NOT pre-increment - only advanceGeneration() burns the budget.
  const newAttempts = gen.attempts + 1;
  await updateRow(backend, gen.id, { attempts: newAttempts });

  // ── Stage 1: Poll Runway ──────────────────────────────────
  try {
    const task = await getTaskStatus(gen.task_id);

    // Still running - roll back the attempt increment (this wasn't a real
    // processing attempt, Runway just hasn't finished yet) and return.
    if (
      task.status === 'PENDING' ||
      task.status === 'THROTTLED' ||
      task.status === 'RUNNING'
    ) {
      await updateRow(backend, gen.id, { attempts: gen.attempts });
      return { status: 'pending', progress: task.progress };
    }

    // Failed/cancelled on Runway side
    if (task.status === 'FAILED' || task.status === 'CANCELLED') {
      const errorMsg = task.failure || 'Runway generation failed';
      const dbStatus = task.status === 'FAILED' ? 'failed' : 'cancelled';
      await updateRow(backend, gen.id, {
        status: dbStatus,
        error: errorMsg,
        claimed_at: null,
      });
      return { status: dbStatus as 'failed' | 'cancelled', error: errorMsg };
    }

    // ── Stage 2: Save to S3 ────────────────────────────────
    const imageUrl = task.output?.[0] || '';
    let s3Key = '';

    if (imageUrl) {
      try {
        const key = outputKey(gen.owner_id, gen.id);
        await copyUrlToS3(imageUrl, key);
        s3Key = key;
      } catch {
        // S3 failed - keep Runway CDN URL (don't fail the generation)
      }
    }

    // ── Stage 3: Mark succeeded ─────────────────────────────
    await updateRow(backend, gen.id, {
      status: 'succeeded',
      image_url: imageUrl,
      s3_key: s3Key,
      claimed_at: null,
      error: '',
    });

    const finalUrl = s3Key
      ? `/api/image?key=${encodeURIComponent(s3Key)}`
      : imageUrl;
    return { status: 'succeeded', url: finalUrl };
  } catch (error) {
    // Transient error - release claim AND roll back the attempt increment.
    // The attempt didn't reach Runway successfully, so don't burn the budget.
    console.error('[worker] Transient error polling Runway:', error);
    await updateRow(backend, gen.id, {
      status: 'pending',
      claimed_at: null,
      attempts: gen.attempts, // restore original count
    });
    return { status: 'pending', error: 'Transient error, will retry' };
  }
}

// ── Cron: Process All Pending ────────────────────────────────

/**
 * Find and process all pending/stale generations.
 * Implements findRunsToProcess + processRun pattern.
 */
export async function processAllPending(
  backend: Backend,
): Promise<{ processed: number; succeeded: number; failed: number }> {
  const staleThreshold = new Date(Date.now() - STALE_CLAIM_MS).toISOString();
  const stats = { processed: 0, succeeded: 0, failed: 0 };

  const { data: rows } = await backend
    .from('generations')
    .select(
      'id, task_id, status, owner_id, claimed_at, attempts, created_at, s3_key, image_url, error',
    )
    .in('status', ['pending', 'processing'])
    .or(`claimed_at.is.null,claimed_at.lt.${staleThreshold}`)
    .order('created_at', { ascending: true })
    .limit(CRON_BATCH_SIZE);

  if (!rows?.length) return stats;

  const now = new Date().toISOString();

  for (const row of rows as GenerationRow[]) {
    try {
      // CAS claim - skip if another worker got there first.
      const claimed = await claimRow(backend, row.id, now, staleThreshold);
      if (!claimed) continue;

      const result = await advanceGeneration(backend, {
        ...row,
        status: 'processing',
        claimed_at: now,
      });

      stats.processed++;
      if (result.status === 'succeeded') stats.succeeded++;
      if (result.status === 'failed' || result.status === 'cancelled')
        stats.failed++;
    } catch (error) {
      console.error(`[cron] Error processing generation ${row.id}:`, error);
      stats.processed++;
      stats.failed++;
    }
  }

  return stats;
}

// ── Helpers ──────────────────────────────────────────────────

async function updateRow(
  backend: Backend,
  id: string,
  data: Record<string, unknown>,
) {
  await backend.from('generations').update(data).eq('id', id);
}

/**
 * Atomically claim a generation row for processing (CAS guard).
 *
 * Returns true if the claim succeeded, false if another worker already
 * claimed it. Uses a WHERE guard so the UPDATE only matches rows that
 * are still in a claimable state: status IN ('pending','processing')
 * AND (claimed_at IS NULL OR claimed_at < staleThreshold).
 */
export async function claimRow(
  backend: Backend,
  id: string,
  now: string,
  staleThreshold: string,
): Promise<boolean> {
  const { data } = await backend
    .from('generations')
    .update({ status: 'processing', claimed_at: now })
    .eq('id', id)
    .in('status', ['pending', 'processing'])
    .or(`claimed_at.is.null,claimed_at.lt.${staleThreshold}`)
    .select('id');

  return !!data?.length;
}
