import type { Category } from '../../types';

interface Props {
  categories: Category[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}

export function CategoryFilter({ categories, selected, onSelect }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
      <button
        className="whitespace-nowrap transition-all"
        onClick={() => onSelect(null)}
        style={{
          padding: '8px 20px',
          borderRadius: 'var(--radius-pill)',
          fontSize: '0.875rem',
          fontWeight: 600,
          border: '1px solid',
          borderColor: selected === null ? 'var(--color-primary)' : 'var(--color-border)',
          backgroundColor: selected === null ? 'var(--color-primary)' : 'transparent',
          color: selected === null ? 'white' : 'var(--color-text-primary)',
          cursor: 'pointer',
        }}
      >
        Tất cả
      </button>
      {categories.map((cat) => (
        <button
          key={cat.id}
          className="whitespace-nowrap transition-all"
          onClick={() => onSelect(cat.id)}
          style={{
            padding: '8px 20px',
            borderRadius: 'var(--radius-pill)',
            fontSize: '0.875rem',
            fontWeight: 600,
            border: '1px solid',
            borderColor: selected === cat.id ? 'var(--color-primary)' : 'var(--color-border)',
            backgroundColor: selected === cat.id ? 'var(--color-primary)' : 'transparent',
            color: selected === cat.id ? 'white' : 'var(--color-text-primary)',
            cursor: 'pointer',
          }}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
