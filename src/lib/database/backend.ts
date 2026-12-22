/**
 * Amplify Gen 3 Backend Client
 *
 * Server: createClientFromEnv() reads AMPLIFY_BACKEND_URL + AMPLIFY_BACKEND_PUBLISHABLE_KEY.
 * Browser: createClient(url, key) with values inlined at build via next.config env.
 *
 * Both use sessionStore: 'cookie' so createServerAuth can read the session.
 */

import {
  createClient,
  createClientFromEnv,
} from '@aws-amplifygen3/backend-client-js';

// ── Server-side client (route handlers, server components) ──

// Module-level singleton. Safe for serverless (Lambda/Edge) where the
// process is short-lived. In a persistent server (e.g. `next start`),
// the client may hold stale connections after long idle periods. The
// Amplify backend client handles reconnection internally, so this is
// acceptable for all current deployment targets.
let _serverClient: ReturnType<typeof createClientFromEnv> | null = null;

export function getBackend() {
  if (!_serverClient) {
    _serverClient = createClientFromEnv();
  }
  return _serverClient;
}

// ── Browser client (singleton, 'use client' code only) ──

let _browserClient: ReturnType<typeof createClient> | null = null;

/**
 * Get the shared browser backend client.
 * Uses env vars inlined by next.config.mjs at build time.
 * sessionStore: 'cookie' so the server can also read the session.
 */
export function getBrowserBackend() {
  if (_browserClient) return _browserClient;

  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

  if (!url || !key) return null;

  _browserClient = createClient(url, key, {
    auth: { sessionStore: 'cookie' },
  });
  return _browserClient;
}
