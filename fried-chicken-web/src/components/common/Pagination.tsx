import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7) return i + 1;
    if (page <= 4) return i + 1;
    if (page >= totalPages - 3) return totalPages - 6 + i;
    return page - 3 + i;
  });

  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      <button
        className="btn-icon"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        style={{ opacity: page <= 1 ? 0.4 : 1 }}
      >
        <ChevronLeft size={18} />
      </button>

      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          className="flex items-center justify-center w-9 h-9 rounded-full text-sm font-semibold transition-all"
          style={{
            backgroundColor: p === page ? 'var(--color-primary)' : 'transparent',
            color: p === page ? 'white' : 'var(--color-text-primary)',
            border: p === page ? 'none' : '1px solid var(--color-border)',
          }}
        >
          {p}
        </button>
      ))}

      <button
        className="btn-icon"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        style={{ opacity: page >= totalPages ? 0.4 : 1 }}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
