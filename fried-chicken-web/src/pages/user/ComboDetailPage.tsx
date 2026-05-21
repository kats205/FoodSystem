import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package, ShoppingCart, ChevronRight, Minus, Plus } from 'lucide-react';
import { menuApi } from '../../api/menuApi';
import { StarRating } from '../../components/rating/StarRating';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useCart } from '../../hooks/useCart';

export default function ComboDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItemAsync, addingItem } = useCart();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const { data: combo, isLoading } = useQuery({
    queryKey: ['combo', id],
    queryFn: () => menuApi.getCombo(Number(id)),
    enabled: !!id,
  });

  if (isLoading) return <LoadingSpinner text="Đang tải..." />;
  if (!combo) {
    return (
      <div style={{ maxWidth: '800px', margin: '4rem auto', padding: '0 1.5rem', textAlign: 'center' }}>
        <h2 className="text-xl font-bold">Không tìm thấy combo</h2>
        <button className="btn-primary mt-4" onClick={() => navigate('/menu')}>Quay lại thực đơn</button>
      </div>
    );
  }

  const handleAddToCart = async () => {
    await addItemAsync({ sellableItemId: combo.sellableItemId, quantity });
    navigate('/menu');
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>
        <Link to="/menu" className="hover:underline" style={{ color: 'var(--color-primary)' }}>Thực đơn</Link>
        <ChevronRight size={14} />
        <span>{combo.name}</span>
      </nav>

      <div className="flex gap-10" style={{ alignItems: 'flex-start' }}>
        {/* Image */}
        <div
          className="flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden"
          style={{ width: '380px', aspectRatio: '1', backgroundColor: 'var(--color-canvas-warm)' }}
        >
          {combo.imageUrl ? (
            <img
              src={combo.imageUrl}
              alt={combo.name}
              className={`w-full h-full object-cover img-fade ${imgLoaded ? 'loaded' : ''}`}
              onLoad={() => setImgLoaded(true)}
            />
          ) : (
            <Package size={64} style={{ color: 'var(--color-secondary)' }} />
          )}
        </div>

        {/* Details */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
              {combo.name}
            </h1>
            <span className="badge" style={{ backgroundColor: 'var(--color-secondary)', color: 'white' }}>
              COMBO
            </span>
          </div>

          {combo.description && (
            <p className="mb-4" style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
              {combo.description}
            </p>
          )}

          {/* Rating */}
          {combo.avgRating != null && combo.avgRating > 0 && (
            <div className="flex items-center gap-2 mb-6">
              <StarRating value={Math.round(combo.avgRating)} size={18} />
              <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                {combo.avgRating.toFixed(1)}
              </span>
            </div>
          )}

          {/* Combo items */}
          {combo.items && combo.items.length > 0 && (
            <div className="mb-6">
              <p className="form-label mb-2">Bao gồm:</p>
              <ul className="flex flex-col gap-2">
                {combo.items.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 text-sm"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <span
                      className="flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold"
                      style={{ backgroundColor: 'var(--color-canvas-warm)', color: 'var(--color-primary)' }}
                    >
                      {item.quantity}
                    </span>
                    {item.productName}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Price */}
          <div className="mb-6">
            <span className="text-3xl font-bold" style={{ color: 'var(--color-primary)' }}>
              {combo.price.toLocaleString('vi-VN')}đ
            </span>
          </div>

          {/* Quantity */}
          <div className="mb-6">
            <p className="form-label mb-2">Số lượng</p>
            <div
              className="inline-flex items-center gap-3"
              style={{
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-pill)',
                padding: '6px 10px',
                background: 'var(--color-surface)',
              }}
            >
              <button
                className="btn-icon"
                style={{ width: 30, height: 30, border: 'none', opacity: quantity <= 1 ? 0.45 : 1 }}
                disabled={quantity <= 1}
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                aria-label="Giảm số lượng"
              >
                <Minus size={14} />
              </button>
              <span className="font-semibold text-center" style={{ minWidth: 28 }}>
                {quantity}
              </span>
              <button
                className="btn-icon"
                style={{ width: 30, height: 30, border: 'none' }}
                onClick={() => setQuantity((value) => value + 1)}
                aria-label="Tăng số lượng"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* Add to cart */}
          <button
            className="btn-primary"
            onClick={handleAddToCart}
            disabled={addingItem}
            style={{ opacity: addingItem ? 0.6 : 1, gap: '0.5rem' }}
          >
            <ShoppingCart size={18} />
            {addingItem ? 'Đang thêm...' : `Thêm ${quantity} vào giỏ hàng`}
          </button>
        </div>
      </div>
    </div>
  );
}
