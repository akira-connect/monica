'use client';

import { useState, useEffect } from 'react';
import { Cloud, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { InlineGoogle } from '@/components/icons/inline-oauth';
import { getBrowserBackend } from '@/lib/database/backend';
import { Button } from '@/components/ui/button';

export default function CloudPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if already signed in
  useEffect(() => {
    const backend = getBrowserBackend();
    if (!backend) {
      setChecking(false);
      return;
    }
    backend.auth
      .getSession()
      .then(({ data }) => {
        if (data?.session?.user) {
          router.replace('/dashboard/studio');
        } else {
          setChecking(false);
        }
      })
      .catch(() => setChecking(false));
  }, [router]);

  const handleGoogleSignIn = async () => {
    const backend = getBrowserBackend();
    if (!backend) {
      setError('Backend not configured. Check AMPLIFY_BACKEND_URL.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data, error: signInError } = await backend.auth.signIn.social({
        provider: 'google',
        callbackURL: `${window.location.origin}/cloud/callback`,
      });

      if (signInError) {
        setError(signInError.message || 'Sign-in failed');
        setLoading(false);
        return;
      }

      // Redirect to Google consent screen
      if (data?.url) {
        window.location.assign(data.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      {/* Nav */}
      <header className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-6 sm:py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/icon.png" alt="Monica" width={32} height={32} />
          <span className="text-base font-semibold tracking-tight text-foreground">
            Monica
          </span>
        </Link>
      </header>

      {/* Auth Card */}
      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <div className="w-full max-w-sm border border-border bg-card p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center bg-primary/10">
              <Cloud size={22} className="text-primary" />
            </div>
            <h1 className="text-lg font-semibold text-foreground">
              Monica Cloud
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Sign in to create AI product photos
            </p>
          </div>

          {error && (
            <div className="mb-4 border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <Button
            onClick={handleGoogleSignIn}
            disabled={loading}
            variant="outline"
            className="w-full gap-2.5"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <InlineGoogle className="h-4 w-4" />
            )}
            Continue with Google
          </Button>

          <p className="mt-6 text-center text-[10px] text-muted-foreground">
            By signing in, you agree to our terms of service.
          </p>

          <div className="mt-6 border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="w-full gap-1.5 text-muted-foreground"
            >
              <Link href="/">
                <ArrowLeft size={12} />
                Back to home
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
