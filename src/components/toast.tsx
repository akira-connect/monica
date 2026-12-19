'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { Check, X, AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

let nextId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = 'success') => {
    const id = ++nextId;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-4 left-1/2 z-[9999] flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 3000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const Icon =
    toast.type === 'success'
      ? Check
      : toast.type === 'error'
        ? X
        : toast.type === 'warning'
          ? AlertTriangle
          : Info;

  return (
    <div
      className={cn(
        'flex items-center gap-2 border bg-card px-4 py-2.5 text-xs font-medium shadow-lg animate-in slide-in-from-top',
        toast.type === 'success' && 'border-v-green/30 text-v-green',
        toast.type === 'error' && 'border-destructive/30 text-destructive',
        toast.type === 'warning' && 'border-v-amber/30 text-v-amber',
        toast.type === 'info' && 'border-v-blue/30 text-v-blue',
      )}
    >
      <Icon size={14} />
      <span className="text-foreground">{toast.message}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
        className="ml-2 text-muted-foreground hover:text-foreground"
      >
        <X size={12} />
      </Button>
    </div>
  );
}
