import type { ReactNode } from 'react';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function TermsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6 sm:py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Image src="/icon.png" alt="Monica" width={28} height={28} />
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Monica
            </span>
          </Link>
          <Button
            asChild
            size="sm"
            className="gap-1.5 bg-brand text-sm font-medium text-background shadow-lg shadow-brand/25 hover:bg-brand/90"
          >
            <Link href="/">
              <ArrowLeft size={14} />
              Back to Home
            </Link>
          </Button>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
        <article>{children}</article>
      </main>
    </div>
  );
}
