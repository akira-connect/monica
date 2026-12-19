import type { NextConfig } from 'next';

import { SECURITY_HEADERS, API_SECURITY_HEADERS } from './src/lib/security/csp';

const nextConfig: NextConfig = {
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY:
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
  async headers() {
    return [
      {
        // Security headers for all HTML pages
        source: '/((?!api/).*)',
        headers: SECURITY_HEADERS,
      },
      {
        // Cache-control headers for API routes
        source: '/api/:path*',
        headers: API_SECURITY_HEADERS,
      },
    ];
  },
};
export default nextConfig;
