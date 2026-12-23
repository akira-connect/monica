/**
 * Content Security Policy and Security Headers for Monica.
 *
 * Monica is a single-deployment app on AWS Amplify Gen 3.
 * Uses a static CSP in next.config headers (no middleware nonce plumbing).
 * The CSP applies to HTML responses; JSON API responses under /api/*
 * receive Cache-Control headers via API_SECURITY_HEADERS.
 *
 * External connections (browser-side):
 *   - Amplify Gen 3 Backend (auth, database, storage)
 *   - Amazon S3 presigned URLs (generated images, profile photos, references)
 *   - Google OAuth (profile photos via lh3.googleusercontent.com)
 *
 * All AI inference (Bedrock, Runway) happens server-side only.
 * Generated images are copied to S3, but fallback image_url from Runway
 * CDNs (CloudFront distributions) can render directly in <img> tags,
 * hence img-src uses `*.cloudfront.net`.
 */

const isProduction = process.env.NODE_ENV === 'production';

// ── Amplify Gen 3 Backend ───────────────────────────────
// The browser client connects to this URL for auth, database, and storage.
// Value is inlined at build time via next.config.ts env.
const AMPLIFY_BACKEND_URL = process.env.AMPLIFY_BACKEND_URL || '';

// ── S3 Bucket ───────────────────────────────────────────
// Presigned URLs use virtual-hosted style: https://{bucket}.s3.{region}.amazonaws.com
// Derive CSP domains from env so they always match the actual bucket.
const BUCKET_NAME = process.env.BUCKET_NAME || '';
const BUCKET_REGION = process.env.BUCKET_REGION || 'us-east-1';

// ── Allowed Domains ─────────────────────────────────────

/**
 * @name AWS_DOMAINS
 * @description Amplify hosting, S3 storage, and backend
 */
const AWS_DOMAINS = [
  'https://monica.amplify.app',
  'https://monica.babysea.live',
  'https://monica.backend.amplify.app',
  'https://*.amplify.app',
  'https://s3.us-east-1.amazonaws.com',
  'https://s3.amazonaws.com',
  ...(BUCKET_NAME
    ? [
        `https://${BUCKET_NAME}.s3.${BUCKET_REGION}.amazonaws.com`,
        `https://${BUCKET_NAME}.s3.amazonaws.com`,
      ]
    : []),
];

/**
 * @name GOOGLE_DOMAINS
 * @description OAuth profile photos
 */
const GOOGLE_DOMAINS = [
  'https://lh3.googleusercontent.com',
  'https://accounts.google.com',
];

// ═════════════════════════════════════════════════════════
// Security Headers
// ═════════════════════════════════════════════════════════

export const SECURITY_HEADERS = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  ...(isProduction
    ? [
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload',
        },
      ]
    : []),
  { key: 'Content-Security-Policy', value: buildContentSecurityPolicy() },
];

export const API_SECURITY_HEADERS = [
  {
    key: 'Cache-Control',
    value: 'no-store, no-cache, must-revalidate, proxy-revalidate',
  },
  { key: 'Pragma', value: 'no-cache' },
  { key: 'Expires', value: '0' },
];

// ═════════════════════════════════════════════════════════
// CSP Builder
// ═════════════════════════════════════════════════════════

function buildContentSecurityPolicy() {
  // ── connect-src: where the browser can fetch/XHR/WebSocket ──
  // blob: needed for blobToDataUrl() in Studio (converts uploaded image to base64)
  const connectHosts = new Set<string>(["'self'", 'blob:', ...AWS_DOMAINS]);
  appendHostFromUrl(connectHosts, AMPLIFY_BACKEND_URL);

  // ── img-src: where the browser can load images from ──
  // Runway CDN uses random CloudFront distributions (e.g., dnf8butk8bbsy.cloudfront.net).
  // *.cloudfront.net covers all Runway distributions without blanket https:.
  const imageHosts = new Set<string>([
    "'self'",
    'data:',
    'blob:',
    'https://*.cloudfront.net',
    ...AWS_DOMAINS,
    ...GOOGLE_DOMAINS,
  ]);

  // ── media-src: audio/video ──
  // Generated video previews could come from inference CDNs.
  // *.cloudfront.net covers Runway video CDN distributions.
  const mediaHosts = new Set<string>([
    "'self'",
    'data:',
    'blob:',
    'https://*.cloudfront.net',
  ]);

  // ── script-src: JavaScript execution ──
  // React dev mode uses eval() for callstack reconstruction.
  // cdn.babysea.live hosts the Goo canvas background used on the sign-in page.
  const scriptHosts = new Set<string>(
    isProduction
      ? ["'self'", "'unsafe-inline'", 'https://cdn.babysea.live']
      : [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          'https://cdn.babysea.live',
        ],
  );

  // ── style-src: CSS ──
  const styleHosts = ["'self'", "'unsafe-inline'"];

  // ── font-src: fonts (Geist is bundled locally) ──
  const fontHosts = ["'self'", 'data:'];

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': Array.from(scriptHosts),
    'script-src-elem': Array.from(scriptHosts),
    'script-src-attr': ["'none'"],
    'style-src': styleHosts,
    'img-src': Array.from(imageHosts),
    'media-src': Array.from(mediaHosts),
    'font-src': fontHosts,
    'connect-src': Array.from(connectHosts),
    'frame-ancestors': ["'none'"],
    'form-action': ["'self'"],
    'base-uri': ["'self'"],
    'object-src': ["'none'"],
    'worker-src': ["'self'", 'blob:'],
    'manifest-src': ["'self'"],
  };

  if (isProduction) {
    directives['upgrade-insecure-requests'] = [];
  }

  return Object.entries(directives)
    .map(([directive, sources]) =>
      sources.length > 0 ? `${directive} ${sources.join(' ')}` : directive,
    )
    .join('; ');
}

function appendHostFromUrl(set: Set<string>, raw: string | undefined) {
  const trimmed = raw?.trim();
  if (!trimmed) return;

  try {
    const url = new URL(trimmed);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      set.add(`${url.protocol}//${url.host}`);
    }
  } catch {
    // ignore invalid URLs; CSP simply will not include them.
  }
}
