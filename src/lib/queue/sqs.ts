/**
 * AWS SQS Queue Client for Generation Tasks.
 *
 * SQS provides reliable async dispatch: the /api/generate route sends
 * a message to the queue after persisting the generation row, ensuring
 * the worker processes it even if the inline attempt is skipped.
 *
 * SQS guarantees:
 *   • At-least-once delivery (message won't be lost)
 *   • Visibility timeout prevents duplicate processing
 *   • Dead-letter queue captures permanently failed messages
 *   • Automatic retry with backoff
 *
 * This is OPTIONAL - if SQS_QUEUE_URL is not set, the system falls
 * back to client polling + cron (which is already robust). SQS adds
 * the "belt" to the existing "suspenders" of polling + cron.
 *
 * Env vars:
 *   SQS_QUEUE_URL - the queue URL (from CloudFormation/CDK/console)
 *   AWS_REGION    - region (defaults to us-east-1)
 */

import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';

// Lazy-init like the S3 client
let _sqs: SQSClient | null = null;

function getSQS(): SQSClient {
  if (!_sqs) {
    _sqs = new SQSClient({
      region: process.env.AWS_REGION || 'us-east-1',
    });
  }
  return _sqs;
}

function getQueueUrl(): string | null {
  return process.env.SQS_QUEUE_URL || null;
}

export interface GenerationMessage {
  generationId: string;
  userId: string;
}

/**
 * Send a generation task to the SQS queue for async processing.
 *
 * Returns true if the message was sent, false if SQS is not configured.
 * Errors are swallowed - SQS dispatch is best-effort because the
 * cron safety net will pick up any missed messages.
 */
export async function enqueueGeneration(
  msg: GenerationMessage,
): Promise<boolean> {
  const queueUrl = getQueueUrl();
  if (!queueUrl) return false;

  try {
    await getSQS().send(
      new SendMessageCommand({
        QueueUrl: queueUrl,
        MessageBody: JSON.stringify(msg),
        // Dedup by generation ID (FIFO queue) or use as message group
        MessageGroupId: msg.userId,
        MessageDeduplicationId: msg.generationId,
      }),
    );
    return true;
  } catch (error) {
    console.error('[sqs] Failed to enqueue generation:', error);
    // Don't throw - cron/polling will pick it up
    return false;
  }
}

/**
 * Check if SQS is configured. Used by the generate route to decide
 * whether to skip inline processing (SQS worker will handle it).
 */
export function isSQSConfigured(): boolean {
  return !!getQueueUrl();
}
