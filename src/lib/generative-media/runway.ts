/**
 * Runway API Client for Monica
 *
 * Uses the official @runwayml/sdk.
 *
 * Fire-and-poll pattern:
 *   createImageTask()  - kicks off a generation, returns taskId (fast, <2s)
 *   getTaskStatus()    - checks task status by ID (fast, <2s)
 *   generateImage()    - legacy: create + poll in one call (can take 60s+)
 *
 * 2 models:
 *   - nano_banana_3 (Google) - fast, good quality, t2i + i2i
 *   - gpt_image_2_6_sunburst (OpenAI) - highest quality, t2i + i2i
 *
 * Both support text-to-image and image-to-image via referenceImages.
 * Output is always PNG for best quality.
 */

import RunwayML, { TaskFailedError } from '@runwayml/sdk';
import { resolveModelRatio } from '../tools/ratio-map';

// Lazy-init: SDK throws at construction if RUNWAYML_API_SECRET is missing,
// which breaks the Next.js build (page data collection). Defer to first call.
let _client: RunwayML | null = null;
function getClient(): RunwayML {
  if (!_client) {
    _client = new RunwayML();
  }
  return _client;
}

// Default model: nano_banana_3 (Google, fast + good quality)
export const DEFAULT_MODEL = 'nano_banana_3';

// ── Helpers ──────────────────────────────────────────────

/** Stable tag for the reference image, referenced in the prompt by the LLM */
const REFERENCE_TAG = 'product';

// ── Types ────────────────────────────────────────────────

export interface RunwayGenerateOptions {
  prompt: string;
  model?: string;
  ratio?: string;
  referenceImageUrl?: string;
}

export interface RunwayResult {
  outputUrl: string | null;
  model: string;
}

export interface TaskStatus {
  id: string;
  status:
    'PENDING' | 'THROTTLED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED';
  output?: string[];
  failure?: string;
  progress?: number;
}

// ── Fire-and-poll API ────────────────────────────────────

/**
 * Kick off an image generation task. Returns the task ID immediately.
 * Does NOT wait for the image - use getTaskStatus() to poll.
 */
export async function createImageTask(
  options: RunwayGenerateOptions,
): Promise<{ taskId: string; model: string }> {
  const {
    prompt,
    model = DEFAULT_MODEL,
    ratio = '1:1',
    referenceImageUrl,
  } = options;

  const modelSlug = model as 'nano_banana_3' | 'gpt_image_2_6_sunburst';
  const nativeRatio = resolveModelRatio(modelSlug, ratio);

  if (model === 'gpt_image_2_6_sunburst') {
    const response = await getClient().textToImage.create({
      model: 'gpt_image_2_6_sunburst',
      promptText: prompt,
      ratio: nativeRatio as '1920:1920',
      outputFormat: 'png',
      quality: 'high',
      reasoningEffort: 'high',
      background: 'auto',
      outputCount: 1,
      ...(referenceImageUrl
        ? { referenceImages: [{ uri: referenceImageUrl, tag: REFERENCE_TAG }] }
        : {}),
    });
    return { taskId: response.id, model };
  }

  // nano_banana_3 (Google) - default
  const response = await getClient().textToImage.create({
    // @ts-expect-error - nano_banana_3 exists server-side, SDK types lag behind
    model: 'nano_banana_3',
    promptText: prompt,
    ratio: nativeRatio as '1024:1024',
    thinkingLevel: 'medium',
    outputCount: 1,
    ...(referenceImageUrl
      ? { referenceImages: [{ uri: referenceImageUrl, tag: REFERENCE_TAG }] }
      : {}),
  });
  return { taskId: response.id, model };
}

/**
 * Check the status of a Runway task by ID. Single API call, fast.
 */
export async function getTaskStatus(taskId: string): Promise<TaskStatus> {
  const task = await getClient().tasks.retrieve(taskId);

  const base = { id: task.id, status: task.status } as TaskStatus;

  if (task.status === 'SUCCEEDED') {
    base.output = task.output;
  } else if (task.status === 'FAILED') {
    base.failure = task.failure;
  } else if (task.status === 'RUNNING') {
    base.progress = task.progress;
  }

  return base;
}

// ── Legacy: single-call generate (kept for reference) ────

/**
 * Generate an image via Runway SDK.
 * Uses waitForTaskOutput() - can take 30-60s. Avoid in serverless routes.
 */
export async function generateImage(
  options: RunwayGenerateOptions,
): Promise<RunwayResult> {
  const {
    prompt,
    model = DEFAULT_MODEL,
    ratio = '1:1',
    referenceImageUrl,
  } = options;

  const modelSlug = model as 'nano_banana_3' | 'gpt_image_2_6_sunburst';
  const nativeRatio = resolveModelRatio(modelSlug, ratio);

  try {
    if (model === 'gpt_image_2_6_sunburst') {
      const task = await getClient()
        .textToImage.create({
          model: 'gpt_image_2_6_sunburst',
          promptText: prompt,
          ratio: nativeRatio as '1920:1920',
          outputFormat: 'png',
          quality: 'high',
          reasoningEffort: 'high',
          background: 'auto',
          outputCount: 1,
          ...(referenceImageUrl
            ? {
                referenceImages: [
                  { uri: referenceImageUrl, tag: REFERENCE_TAG },
                ],
              }
            : {}),
        })
        .waitForTaskOutput();

      return {
        outputUrl: task.output?.[0] || null,
        model,
      };
    }

    const task = await getClient()
      .textToImage.create({
        // @ts-expect-error - nano_banana_3 exists server-side, SDK types lag behind
        model: 'nano_banana_3',
        promptText: prompt,
        ratio: nativeRatio as '1024:1024',
        thinkingLevel: 'medium',
        outputCount: 1,
        ...(referenceImageUrl
          ? {
              referenceImages: [{ uri: referenceImageUrl, tag: REFERENCE_TAG }],
            }
          : {}),
      })
      .waitForTaskOutput();

    return {
      outputUrl: task.output?.[0] || null,
      model,
    };
  } catch (error) {
    if (error instanceof TaskFailedError) {
      const details = error.taskDetails as { failure?: string };
      throw new Error(
        `Image generation failed: ${details.failure || 'Unknown error'}`,
      );
    }
    throw error;
  }
}
