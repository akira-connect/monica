'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { getBrowserBackend } from '@/lib/database/backend';

export default function CloudCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const backend = getBrowserBackend();
    if (!backend) {
      setError('Backend not configured.');
      return;
    }

    backend.auth
      .getSession()
      .then(({ data }) => {
        if (data?.session?.user) {
          router.replace('/dashboard/studio');
        } else {
          setError('Sign-in failed. Please try again.');
        }
      })
      .catch(() => {
        setError('Something went wrong during sign-in.');
      });
  }, [router]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <div className="border border-v-red/20 bg-v-red/5 px-4 py-3 text-sm text-v-red">
          {error}
        </div>
        <a
          href="/cloud"
          className="text-xs text-muted-foreground transition-colors hover:text-primary"
        >
          Try again
        </a>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
      <Loader2 size={24} className="animate-spin text-primary" />
      <p className="text-xs text-muted-foreground">Signing you in...</p>
    </div>
  );
}
