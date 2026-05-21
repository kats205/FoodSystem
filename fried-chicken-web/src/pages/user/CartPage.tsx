import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { CartItemRow } from '../../components/cart/CartItemRow';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';

export default function CartPage() {
  const navigate = useNavigate();
  const { cart, isLoading, clearCart } = useCart();

  if (isLoading) return <LoadingSpinner text="Đang tải giỏ hàng..." />;

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-primary-dark)' }}>
        Giỏ hàng của tôi
      </h1>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={48} strokeWidth={1.5} />}
          title="Giỏ hàng trống"
          description="Hãy thêm vào vài món ngon nhé!"
          action={
            <button className="btn-primary" onClick={() => navigate('/menu')}>
              Đi đến thực đơn
            </button>
          }
        />
      ) : (
        <div className="flex gap-8" style={{ alignItems: 'flex-start' }}>
          {/* Item list */}
          <div className="flex-1">
            <div
              className={items.length > 5 ? 'cart-items-scroll' : undefined}
              style={{
                maxHeight: items.length > 5 ? 520 : undefined,
                overflowY: items.length > 5 ? 'auto' : undefined,
                overflowX: 'hidden',
              }}
            >
              {items.map((item) => (
                <CartItemRow key={item.id} item={item} />
              ))}
            </div>

            <button
              className="btn-secondary btn-sm mt-4"
              onClick={() => clearCart()}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Trash2 size={14} />
              Xóa toàn bộ giỏ hàng
            </button>
          </div>

          {/* Summary sticky */}
          <div style={{ width: 280, flexShrink: 0 }}>
            <div className="card" style={{ padding: '1.25rem' }}>
              <div className="flex justify-between mb-4">
                <span style={{ color: 'var(--color-text-secondary)' }}>Tạm tính</span>
                <span className="font-bold" style={{ color: 'var(--color-text-primary)' }}>
                  {subtotal.toLocaleString('vi-VN')}đ
                </span>
              </div>
              <button
                className="btn-primary w-full"
                onClick={() => navigate('/checkout')}
              >
                Tiếp tục đặt hàng
              </button>
              <button
                className="btn-secondary w-full mt-2"
                onClick={() => navigate('/menu')}
              >
                Tiếp tục mua hàng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
