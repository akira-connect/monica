'use client';

import { useEffect } from 'react';
import { getBrowserBackend } from '@/lib/database/backend';

/**
 * Silent OAuth code exchanger.
 * After Google OAuth, the backend redirects to the root with amplifygen3_return
 * and amplifygen3_resume params. This component exchanges the token and
 * redirects directly to the dashboard.
 */
export function AuthCodeExchanger() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resume = params.get('amplifygen3_resume');
    if (!resume && !params.has('code')) return;

    // Hide the page while exchanging - no homepage flash
    document.body.style.opacity = '0';

    const backend = getBrowserBackend();
    if (!backend) {
      document.body.style.opacity = '1';
      return;
    }

    backend.auth
      .getSession()
      .then(({ data }) => {
        if (data?.session?.user) {
          window.location.replace('/dashboard/studio');
        } else {
          document.body.style.opacity = '1';
        }
      })
      .catch(() => {
        // Exchange failed - show the page and let the user try again
        document.body.style.opacity = '1';
      });
  }, []);

  return null;
}
