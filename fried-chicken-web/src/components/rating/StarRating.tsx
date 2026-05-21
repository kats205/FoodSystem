import { Star } from 'lucide-react';

interface Props {
  value: number;
  max?: number;
  onChange?: (star: number) => void;
  size?: number;
}

export function StarRating({ value, max = 5, onChange, size = 20 }: Props) {
  const interactive = !!onChange;

  return (
    <div className="inline-flex gap-0.5">
      {Array.from({ length: max }, (_, i) => i + 1).map((star) => (
        <button
          key={star}
          type="button"
          disabled={!interactive}
          onClick={() => onChange?.(star)}
          className="transition-all"
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: interactive ? 'pointer' : 'default',
            color: star <= value ? 'var(--color-secondary)' : 'var(--color-border)',
            transform: interactive ? undefined : 'none',
          }}
          onMouseEnter={(e) => { if (interactive) (e.currentTarget as HTMLElement).style.transform = 'scale(1.2)'; }}
          onMouseLeave={(e) => { if (interactive) (e.currentTarget as HTMLElement).style.transform = ''; }}
        >
          <Star size={size} fill={star <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  );
}
