import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UtensilsCrossed, Star } from 'lucide-react';
import type { Product } from '../../types';

export function ProductCard({ product }: { product: Product }) {
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);
  const lowestPrice = product.variants?.length
    ? Math.min(...product.variants.map((v) => v.price))
    : null;

  return (
    <div
      className="card overflow-hidden cursor-pointer transition-all"
      style={{ padding: 0 }}
      onClick={() => navigate(`/products/${product.id}`)}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-float)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-card)'; }}
    >
      {/* Image placeholder */}
      <div
        className="flex items-center justify-center"
        style={{ aspectRatio: '4/3', backgroundColor: 'var(--color-canvas-warm)', position: 'relative', overflow: 'hidden' }}
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className={`w-full h-full object-cover img-fade ${imgLoaded ? 'loaded' : ''}`}
            onLoad={() => setImgLoaded(true)}
          />
        ) : (
          <UtensilsCrossed size={40} style={{ color: 'var(--color-secondary)' }} />
        )}
      </div>

      {/* Info */}
      <div style={{ padding: '1rem 1.25rem 1.25rem' }}>
        <h3 className="font-semibold text-base" style={{ color: 'var(--color-text-primary)' }}>
          {product.name}
        </h3>

        <div className="flex items-center justify-between mt-2">
          <span className="font-bold" style={{ color: 'var(--color-primary)', fontSize: '1.1rem' }}>
            {lowestPrice != null ? `${lowestPrice.toLocaleString('vi-VN')}đ` : '—'}
          </span>

          {product.avgRating != null && product.avgRating > 0 && (
            <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--color-secondary)' }}>
              <Star size={14} fill="currentColor" />
              {product.avgRating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
