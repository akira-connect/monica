'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global error:', error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-black antialiased">
        <div className="text-center">
          <h1 className="text-lg font-semibold text-[#EDEDED]">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-xs text-sm text-[#A0A0A0]">
            An unexpected error occurred. Please try again.
          </p>
          <button
            onClick={reset}
            className="mt-4 border border-[#2E2E2E] bg-[#1A1A1A] px-4 py-2 text-sm font-medium text-[#EDEDED] transition-colors hover:bg-[#2E2E2E]"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
