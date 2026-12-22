'use client';

import { useState, useEffect } from 'react';
import { ArrowLeft, Cloud, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { InlineGoogle } from '@/components/icons/inline-oauth';
import { getBrowserBackend } from '@/lib/database/backend';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { GooBackground } from '@/lib/tools/goo-background';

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
    <div className="relative flex min-h-dvh flex-col bg-background">
      {/* Goo canvas background */}
      <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <GooBackground />
      </div>

      {/* Auth Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4">
        <Card className="w-full max-w-sm border-border bg-background">
          <CardHeader className="items-center justify-items-center text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center bg-primary/10">
              <Cloud size={32} className="text-primary" />
            </div>
            <CardTitle className="text-lg">Monica Cloud</CardTitle>
            <CardDescription className="text-sm">
              Sign in to create AI product photos
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <div className="border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
                {error}
              </div>
            )}

            <Button
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full gap-2.5 bg-v-white text-background hover:bg-v-white/90"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <InlineGoogle className="h-4 w-4" />
              )}
              Continue with Google
            </Button>

            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                or
              </span>
              <Separator className="flex-1" />
            </div>

            <Button
              variant="outline"
              size="default"
              asChild
              className="w-full gap-1.5"
            >
              <Link href="/">
                <ArrowLeft size={14} />
                Back to Home
              </Link>
            </Button>
          </CardContent>

          <CardFooter>
            <p className="w-full text-center text-[12px] text-muted-foreground">
              By signing in, you agree to our{' '}
              <Link
                href="/terms"
                className="text-primary underline-offset-2 hover:underline"
              >
                terms of service
              </Link>
              .
            </p>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
