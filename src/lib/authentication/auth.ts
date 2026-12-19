/**
 * Server-side auth helper.
 * Reads the session cookie set by sessionStore: 'cookie' on the browser client.
 */

import { cookies } from 'next/headers';
import { createServerAuth } from '@aws-amplifygen3/auth-js/server';

export async function getServerSession() {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;

  if (!url || !key) return null;

  try {
    const auth = createServerAuth({
      baseUrl: `${url}/auth`,
      publishableKey: key,
      cookies: await cookies(),
    });

    const { data } = await auth.getSession();
    return data?.session ?? null;
  } catch {
    return null;
  }
}
