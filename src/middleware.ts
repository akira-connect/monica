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
const OLD_HOSTS = ['monica.amplify.app'];

export function middleware(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0] ?? '';

  if (OLD_HOSTS.includes(host)) {
    const url = request.nextUrl.clone();
    url.host = CANONICAL_HOST;
    url.port = '';
    url.protocol = 'https';
    return NextResponse.redirect(url, 301);
  }

  return NextResponse.next();
}

export const config = {
  // Run on all paths except Next.js internals and static files
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
