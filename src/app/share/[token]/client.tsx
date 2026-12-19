'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface Props {
  imageUrl: string;
  platform: string;
  format: string;
  ratio: string;
  width: number;
  height: number;
  prompt: string;
  vibes: string[];
  moods: string[];
  purpose: string;
}

export default function SharePageClient({
  imageUrl,
  platform,
  format,
  ratio,
  width,
  height,
  prompt,
  vibes,
  moods,
  purpose,
}: Props) {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/icon.png" alt="Monica" className="h-7 w-7" />
            <span className="text-[15px] font-semibold tracking-tight text-foreground">
              Monica
            </span>
          </Link>
          <Link
            href="/cloud"
            className="border border-brand bg-brand px-4 py-1.5 text-xs font-medium text-background shadow-lg shadow-brand/25 transition-colors hover:bg-brand/90"
          >
            Try Monica Free →
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex gap-8">
          {/* Image */}
          <div className="flex-1">
            <div className="overflow-hidden border border-border bg-card">
              <img
                src={imageUrl}
                alt={`${platform} ${format}`}
                className="h-auto w-full"
              />
            </div>
          </div>

          {/* Details */}
          <div className="w-80 shrink-0 space-y-5">
            <div>
              <h1 className="text-xl font-semibold text-foreground">
                {platform} — {format}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {ratio} · {width}×{height}
              </p>
            </div>

            {prompt && (
              <div>
                <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Prompt
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {prompt}
                </p>
              </div>
            )}

            {vibes.length > 0 && (
              <div>
                <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Vibes
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {vibes.map((v) => (
                    <Badge key={v} variant="outline" className="text-xs">
                      {v}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {moods.length > 0 && (
              <div>
                <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Moods
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {moods.map((m) => (
                    <Badge key={m} variant="outline" className="text-xs">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {purpose && (
              <div>
                <h3 className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Purpose
                </h3>
                <Badge variant="outline" className="text-xs">
                  {purpose}
                </Badge>
              </div>
            )}

            <Separator className="mt-3" />
            <div className="pt-4">
              <p className="text-xs text-muted-foreground">
                Created with Monica: Zero-effort AI product photography. Upload
                a photo, pick a vibe, get every social media size instantly.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
