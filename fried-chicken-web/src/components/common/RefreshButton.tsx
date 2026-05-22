import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

interface RefreshButtonProps {
  queryKeys: string[][];
}

export function RefreshButton({ queryKeys }: RefreshButtonProps) {
  const qc = useQueryClient();
  const [spinning, setSpinning] = useState(false);

  const handleRefresh = async () => {
    setSpinning(true);
    await Promise.all(queryKeys.map((key) => qc.invalidateQueries({ queryKey: key })));
    setTimeout(() => setSpinning(false), 600);
  };

  return (
    <button
      onClick={handleRefresh}
      title="Làm mới"
      style={{
        background: 'none',
        border: '1.5px solid var(--color-border)',
        borderRadius: '8px',
        padding: '6px 10px',
        cursor: 'pointer',
        color: 'var(--color-text-secondary)',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '0.85rem',
        transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-primary)';
        (e.currentTarget as HTMLButtonElement).style.color = 'var(--color-primary)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)';
        (e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-secondary)';
      }}
    >
      <RefreshCw
        size={15}
        style={{
          transition: 'transform 0.6s ease',
          transform: spinning ? 'rotate(360deg)' : 'rotate(0deg)',
        }}
      />
      Làm mới
    </button>
  );
}
