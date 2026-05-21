import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between mt-4 border-t pt-4 border-gray-200">
      <div className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
        Trang <span className="font-semibold">{currentPage}</span> / {totalPages}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="btn-secondary flex items-center justify-center disabled:opacity-50"
          style={{ padding: '6px 10px', minWidth: 'unset' }}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="btn-secondary flex items-center justify-center disabled:opacity-50"
          style={{ padding: '6px 10px', minWidth: 'unset' }}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
