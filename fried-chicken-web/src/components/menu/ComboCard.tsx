import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Star } from 'lucide-react';
import type { Combo } from '../../types';

export function ComboCard({ combo }: { combo: Combo }) {
  const navigate = useNavigate();
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div
      className="card overflow-hidden cursor-pointer transition-all"
      style={{ padding: 0 }}
      onClick={() => navigate(`/combos/${combo.id}`)}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-float)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-card)'; }}
    >
      {/* Image */}
      <div className="relative" style={{ aspectRatio: '4/3', backgroundColor: 'var(--color-canvas-warm)', overflow: 'hidden' }}>
        {combo.imageUrl ? (
          <img
            src={combo.imageUrl}
            alt={combo.name}
            className={`w-full h-full object-cover img-fade ${imgLoaded ? 'loaded' : ''}`}
            onLoad={() => setImgLoaded(true)}
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full">
            <Package size={40} style={{ color: 'var(--color-secondary)' }} />
          </div>
        )}
        {/* COMBO badge */}
        <span
          className="absolute top-3 left-3 badge"
          style={{ backgroundColor: 'var(--color-secondary)', color: 'white' }}
        >
          COMBO
        </span>
      </div>

      {/* Info */}
      <div style={{ padding: '1rem 1.25rem 1.25rem' }}>
        <h3 className="font-semibold text-base" style={{ color: 'var(--color-text-primary)' }}>
          {combo.name}
        </h3>

        <div className="flex items-center justify-between mt-2">
          <span className="font-bold" style={{ color: 'var(--color-primary)', fontSize: '1.1rem' }}>
            {combo.price.toLocaleString('vi-VN')}đ
          </span>

          {combo.avgRating != null && combo.avgRating > 0 && (
            <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--color-secondary)' }}>
              <Star size={14} fill="currentColor" />
              {combo.avgRating.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
