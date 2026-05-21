import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { UtensilsCrossed, ShoppingCart, ChevronRight, Minus, Plus } from 'lucide-react';
import { menuApi } from '../../api/menuApi';
import { VariantSelector } from '../../components/menu/VariantSelector';
import { ProductAddons } from '../../components/menu/ProductAddons';
import { StarRating } from '../../components/rating/StarRating';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useCart } from '../../hooks/useCart';
import type { ProductVariant } from '../../types';

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItemAsync } = useCart();
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<{ sellableItemId: number; quantity: number }[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', id],
    queryFn: () => menuApi.getProduct(Number(id)),
    enabled: !!id,
  });

  // Auto-select first variant when product loads
  if (product?.variants?.length && !selectedVariant) {
    setSelectedVariant(product.variants[0]);
  }

  if (isLoading) return <LoadingSpinner text="Đang tải..." />;
  if (!product) {
    return (
      <div style={{ maxWidth: '800px', margin: '4rem auto', padding: '0 1.5rem', textAlign: 'center' }}>
        <h2 className="text-xl font-bold">Không tìm thấy sản phẩm</h2>
        <button className="btn-primary mt-4" onClick={() => navigate('/menu')}>Quay lại thực đơn</button>
      </div>
    );
  }

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    setIsAdding(true);
    try {
      // 1. Add main item
      await addItemAsync({ sellableItemId: selectedVariant.sellableItemId, quantity });
      // 2. Add addons
      for (const addon of selectedAddons) {
        await addItemAsync(addon);
      }
      navigate('/menu');
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-sm mb-6" style={{ color: 'var(--color-text-secondary)' }}>
        <Link to="/menu" className="hover:underline" style={{ color: 'var(--color-primary)' }}>Thực đơn</Link>
        <ChevronRight size={14} />
        <span>{product.name}</span>
      </nav>

      <div className="flex gap-10" style={{ alignItems: 'flex-start' }}>
        {/* Image */}
        <div
          className="flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden"
          style={{ width: '380px', aspectRatio: '1', backgroundColor: 'var(--color-canvas-warm)' }}
        >
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className={`w-full h-full object-cover img-fade ${imgLoaded ? 'loaded' : ''}`}
              onLoad={() => setImgLoaded(true)}
            />
          ) : (
            <UtensilsCrossed size={64} style={{ color: 'var(--color-secondary)' }} />
          )}
        </div>

        {/* Details */}
        <div className="flex-1">
          <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--color-text-primary)' }}>
            {product.name}
          </h1>

          {product.description && (
            <p className="mb-4" style={{ color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
              {product.description}
            </p>
          )}

          {/* Rating */}
          {product.avgRating != null && product.avgRating > 0 && (
            <div className="flex items-center gap-2 mb-6">
              <StarRating value={Math.round(product.avgRating)} size={18} />
              <span className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                {product.avgRating.toFixed(1)}
              </span>
            </div>
          )}

          {/* Variant selector */}
          {product.variants && product.variants.length > 0 && (
            <div className="mb-6">
              <VariantSelector
                variants={product.variants}
                selected={selectedVariant}
                onSelect={setSelectedVariant}
              />
            </div>
          )}

          {/* Price */}
          <div className="mb-6">
            <span className="text-3xl font-bold" style={{ color: 'var(--color-primary)' }}>
              {selectedVariant
                ? `${selectedVariant.price.toLocaleString('vi-VN')}đ`
                : '—'}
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
        </div>
      </div>

      {/* Add-ons */}
      <ProductAddons currentProduct={product} onAddonsChange={setSelectedAddons} />

      {/* Add to cart */}
      <div className="mt-8 pt-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <button
          className="btn-primary w-full"
          onClick={handleAddToCart}
          disabled={!selectedVariant || isAdding}
          style={{ opacity: !selectedVariant || isAdding ? 0.6 : 1, gap: '0.5rem', padding: '1rem', fontSize: '1.1rem' }}
        >
          <ShoppingCart size={20} />
          {isAdding ? 'Đang thêm...' : `Thêm ${quantity} vào giỏ hàng`}
        </button>
      </div>
    </div>
  );
}
