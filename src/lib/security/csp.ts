/**
 * Content Security Policy and Security Headers for Monica.
 *
 * Monica is a single-deployment app on AWS Amplify Gen 3.
 * Uses a static CSP in next.config headers (no middleware nonce plumbing).
 * The CSP applies to HTML responses; JSON API responses under /api/*
 * receive Cache-Control headers via API_SECURITY_HEADERS.
 *
 * External connections:
 *   - Amplify Gen 3 Backend (auth, database, storage)
 *   - Amazon S3 presigned URLs (generated images, profile photos, references)
 *   - Google OAuth (profile photos via lh3.googleusercontent.com)
 *
 * All AI inference (Bedrock, Runway) happens server-side only.
 */

const isProduction = process.env.NODE_ENV === 'production';

// ── Amplify Gen 3 Backend ───────────────────────────────
// The browser client connects to this URL for auth, database, and storage.
// Value is inlined at build time via next.config.mjs env.
const AMPLIFY_BACKEND_URL = process.env.AMPLIFY_BACKEND_URL || '';

// ── Allowed Domains ─────────────────────────────────────

/**
 * @name AWS_DOMAINS
 * @description Amplify hosting, S3 storage, and backend
 */
const AWS_DOMAINS = [
  'https://monica.amplify.app',
  'https://monica.backend.amplify.app',
  'https://*.amplify.app', // deployment preview URLs (e.g. 4w4efgj4pd--monica.amplify.app)
  'https://s3.us-east-1.amazonaws.com',
  'https://s3.amazonaws.com',
  'https://monica-772217230793-us-east-1.s3.us-east-1.amazonaws.com',
  'https://monica-772217230793-us-east-1.s3.amazonaws.com',
] as const;

/**
 * @name GOOGLE_DOMAINS
 * @description OAuth profile photos
 */
const GOOGLE_DOMAINS = [
  'https://lh3.googleusercontent.com', // Google profile photos
  'https://accounts.google.com', // OAuth flow
] as const;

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
  const connectHosts = new Set<string>(["'self'", ...AWS_DOMAINS]);
  appendHostFromUrl(connectHosts, AMPLIFY_BACKEND_URL);

  // ── img-src: where the browser can load images from ──
  const imageHosts = new Set<string>([
    "'self'",
    'data:',
    'blob:',
    ...AWS_DOMAINS,
    ...GOOGLE_DOMAINS,
  ]);

  // ── script-src: JavaScript execution ──
  // React dev mode uses eval() for callstack reconstruction.
  const scriptHosts = new Set<string>(
    isProduction
      ? ["'self'", "'unsafe-inline'"]
      : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
  );

  // ── style-src: CSS ──
  // unsafe-inline needed for Tailwind's runtime styles and Base UI
  const styleHosts = ["'self'", "'unsafe-inline'"];

  // ── font-src: fonts ──
  // Geist is bundled locally, no external font loading
  const fontHosts = ["'self'", 'data:'];

  // ── media-src: audio/video ──
  const mediaHosts = ["'self'", 'data:', 'blob:'];

  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': Array.from(scriptHosts),
    'script-src-elem': Array.from(scriptHosts),
    'script-src-attr': ["'none'"],
    'style-src': styleHosts,
    'img-src': Array.from(imageHosts),
    'media-src': mediaHosts,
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
