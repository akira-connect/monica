import { Loader2 } from 'lucide-react';

export default function StudioLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 size={24} className="animate-spin text-primary" />
    </div>
  );
}
