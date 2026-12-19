/**
 * Amazon Bedrock Client for Monica
 *
 * Uses raw fetch + Bearer token.
 * Calls the Converse API endpoint directly.
 * Token is from: AWS Console → Bedrock → Playground → API request → Bearer token
 */

const BEDROCK_REGION = process.env.AWS_REGION || 'us-east-1';
const BEDROCK_MODEL =
  process.env.BEDROCK_MODEL_ID || 'us.amazon.nova-lite-v1:0';
const BEDROCK_TOKEN = process.env.BEDROCK_TOKEN || '';
const BEDROCK_TIMEOUT_MS = 60_000;

export interface BedrockResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

/**
 * Send a prompt to Amazon Nova 2 Lite via Bedrock Converse API.
 * Uses Bearer token auth (not SigV4).
 */
export async function invokeNova(
  systemPrompt: string,
  userMessage: string,
  options?: { maxTokens?: number; temperature?: number },
): Promise<BedrockResponse> {
  if (!BEDROCK_TOKEN) {
    throw new Error(
      'BEDROCK_TOKEN is not configured. Get it from AWS Bedrock Console.',
    );
  }

  const endpoint = `https://bedrock-runtime.${BEDROCK_REGION}.amazonaws.com/model/${encodeURIComponent(BEDROCK_MODEL)}/converse`;

  const body = {
    messages: [
      {
        role: 'user',
        content: [{ text: userMessage }],
      },
    ],
    system: [{ text: systemPrompt }],
    inferenceConfig: {
      maxTokens: options?.maxTokens ?? 2048,
      temperature: options?.temperature ?? 0.7,
    },
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BEDROCK_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${BEDROCK_TOKEN}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Bedrock API error ${response.status}: ${errorBody}`);
    }

    const data = await response.json();

    const text = data.output?.message?.content?.[0]?.text ?? '';
    const usage = data.usage;

    return {
      text,
      inputTokens: usage?.inputTokens ?? 0,
      outputTokens: usage?.outputTokens ?? 0,
    };
  } finally {
    clearTimeout(timeout);
  }
}
