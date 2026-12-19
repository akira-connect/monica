'use client';

import { useEffect } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard error:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <AlertTriangle size={32} className="mb-3 text-destructive" />
      <h3 className="text-sm font-medium text-foreground">
        Something went wrong
      </h3>
      <p className="mt-1 max-w-[280px] text-xs text-muted-foreground">
        {error.message || 'An unexpected error occurred.'}
      </p>
      <Button
        onClick={reset}
        variant="outline"
        size="sm"
        className="mt-4 border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
      >
        Try again
      </Button>
    </div>
  );
}
