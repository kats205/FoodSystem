import type { ProductVariant } from '../../types';

interface Props {
  variants: ProductVariant[];
  selected: ProductVariant | null;
  onSelect: (variant: ProductVariant) => void;
}

export function VariantSelector({ variants, selected, onSelect }: Props) {
  // Group by unique sizes and sauces
  const sizes = [...new Set(variants.map((v) => v.size).filter((s): s is string => Boolean(s)))];
  const sauces = [...new Set(variants.map((v) => v.sauce).filter((s): s is string => Boolean(s)))];

  const selectedSize = selected?.size ?? sizes[0] ?? '';
  const selectedSauce = selected?.sauce ?? sauces[0] ?? '';

  const handleSelect = (size: string, sauce: string) => {
    const match = variants.find((v) => v.size === size && v.sauce === sauce);
    if (match) onSelect(match);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Size selector */}
      {sizes.length > 0 && (
        <div>
          <p className="form-label mb-2">Kích cỡ</p>
          <div className="flex gap-2 flex-wrap">
            {sizes.map((size) => (
              <button
                key={size}
                onClick={() => handleSelect(size, selectedSauce)}
                className="transition-all"
                style={{
                  padding: '8px 20px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '2px solid',
                  borderColor: selectedSize === size ? 'var(--color-primary)' : 'var(--color-border)',
                  backgroundColor: selectedSize === size ? 'rgba(220, 38, 38, 0.08)' : 'transparent',
                  color: selectedSize === size ? 'var(--color-primary)' : 'var(--color-text-primary)',
                  cursor: 'pointer',
                }}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sauce selector */}
      {sauces.length > 0 && (
        <div>
          <p className="form-label mb-2">Nước chấm</p>
          <div className="flex gap-2 flex-wrap">
            {sauces.map((sauce) => (
              <button
                key={sauce}
                onClick={() => handleSelect(selectedSize, sauce)}
                className="transition-all"
                style={{
                  padding: '8px 20px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '2px solid',
                  borderColor: selectedSauce === sauce ? 'var(--color-primary)' : 'var(--color-border)',
                  backgroundColor: selectedSauce === sauce ? 'rgba(220, 38, 38, 0.08)' : 'transparent',
                  color: selectedSauce === sauce ? 'var(--color-primary)' : 'var(--color-text-primary)',
                  cursor: 'pointer',
                }}
              >
                {sauce}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
