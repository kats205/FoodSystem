import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ size = 32, text }: { size?: number; text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <Loader2 size={size} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
      {text && <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{text}</p>}
    </div>
  );
}
