'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImageWithLoaderProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  /** Called when the image has loaded - parent can use to gate buttons */
  onLoaded?: () => void;
  /** Called when the image fails to load - parent can show fallback UI */
  onError?: () => void;
  /** Label shown under the spinner while loading. Default: "Loading…" */
  loadingLabel?: string;
}

/**
 * Image element with a centered loading spinner shown until the image loads.
 * Renders children (overlay buttons, badges) only after the image has loaded,
 * so users don't see action buttons on a blank placeholder.
 */
export function ImageWithLoader({
  src,
  alt,
  className,
  loading,
  onLoaded,
  onError: onErrorProp,
  loadingLabel = 'Loading…',
}: ImageWithLoaderProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return (
    <>
      {/* Loading placeholder */}
      {!loaded && !errored && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
          <Loader2 size={20} className="animate-spin text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">
            {loadingLabel}
          </span>
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={cn(className, !loaded && 'opacity-0')}
        loading={loading}
        onLoad={() => {
          setLoaded(true);
          onLoaded?.();
        }}
        onError={() => {
          setErrored(true);
          onErrorProp?.();
        }}
      />
    </>
  );
}

/** Hook-free helper: use `loaded` state in parent when you need to gate siblings. */
export function useImageLoaded() {
  const [loaded, setLoaded] = useState(false);
  return { loaded, onLoaded: () => setLoaded(true) };
}
