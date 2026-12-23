import { NextRequest, NextResponse } from 'next/server';

/**
 * Redirect the default Amplify domain to the custom domain.
 *
 * The default `monica.babysea.live` domain cannot be removed or redirected
 * via the Amplify domain system - it always exists. This middleware returns
 * a 301 permanent redirect to `monica.babysea.live` for any request that
 * arrives on the old domain, preserving the path and query string.
 *
 * Runs at the edge before the app handles the request.
 * Does not affect `localhost` or preview environments.
 */

const CANONICAL_HOST = 'monica.babysea.live';

export function middleware(request: NextRequest) {
  // Whitelist approach: redirect anything that is NOT the canonical host.
  // Skip localhost (dev) and deployment-specific URLs (preview envs).
  const host = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    request.nextUrl.hostname ||
    ''
  ).split(':')[0];

  // Allow: canonical domain, localhost, empty (edge case)
  if (
    host === CANONICAL_HOST ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '' ||
    host.includes('--') // Amplify deployment/preview URLs contain --
  ) {
    return NextResponse.next();
  }

  // Everything else (including monica.amplify.app) → redirect to canonical
  const destination = new URL(request.url);
  destination.hostname = CANONICAL_HOST;
  destination.port = '';
  destination.protocol = 'https:';
  return NextResponse.redirect(destination, 301);
}

export const config = {
  // Run on all paths except Next.js internals and static files
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
