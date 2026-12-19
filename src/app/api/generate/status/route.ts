import { NextRequest, NextResponse } from 'next/server';
import { getTaskStatus } from '@/lib/generative-media/runway';
import { getServerSession } from '@/lib/authentication/auth';

/**
 * @deprecated Use /api/generate/poll?id=<generation_uuid> instead.
 *
 * Legacy Phase 2: check a Runway task's status by task ID.
 * Kept for backward compatibility with any in-flight requests.
 * New code uses /api/generate/poll which reads task_id from the DB
 * and also saves the result when done (poll-and-advance pattern).
 */
export async function GET(request: NextRequest) {
  // Auth gate
  const session = await getServerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const taskId = request.nextUrl.searchParams.get('taskId');

  if (!taskId) {
    return NextResponse.json({ error: 'Missing taskId' }, { status: 400 });
  }

  try {
    const task = await getTaskStatus(taskId);

    if (
      task.status === 'PENDING' ||
      task.status === 'THROTTLED' ||
      task.status === 'RUNNING'
    ) {
      return NextResponse.json({
        status: task.status,
        progress: task.progress,
      });
    }

    if (task.status === 'FAILED' || task.status === 'CANCELLED') {
      return NextResponse.json({
        status: task.status,
        error: task.failure || 'Generation failed',
      });
    }

    // SUCCEEDED - return the Runway CDN URL; client will call /api/generate/save
    return NextResponse.json({
      status: 'SUCCEEDED',
      url: task.output?.[0] || null,
    });
  } catch (error) {
    console.error('[/api/generate/status] Error:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to check task status';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
