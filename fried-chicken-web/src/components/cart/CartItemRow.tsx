import { Minus, Plus, Trash2, UtensilsCrossed, Package } from 'lucide-react';
import type { CartItem } from '../../types';
import { useCart } from '../../hooks/useCart';

export function CartItemRow({ item }: { item: CartItem }) {
  const { updateItem, removeItem } = useCart();
  const lineTotal = item.unitPrice * item.quantity;

  return (
    <div
      className="flex items-center gap-4"
      style={{ minHeight: 104, padding: '1rem 0', borderBottom: '1px solid var(--color-border)' }}
    >
      {/* Thumbnail placeholder */}
      <div
        className="flex-shrink-0 flex items-center justify-center rounded-xl overflow-hidden"
        style={{ width: 72, height: 72, backgroundColor: 'var(--color-canvas-warm)' }}
      >
        {item.imageUrl ? (
          <img src={item.imageUrl} alt={item.itemName} className="w-full h-full object-cover" />
        ) : item.itemType === 'COMBO' ? (
          <Package size={28} style={{ color: 'var(--color-secondary)' }} />
        ) : (
          <UtensilsCrossed size={28} style={{ color: 'var(--color-secondary)' }} />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold truncate" style={{ color: 'var(--color-text-primary)' }}>
          {item.itemName}
        </p>
        {(item.size || item.sauce) && (
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
            {[item.size, item.sauce].filter(Boolean).join(' · ')}
          </p>
        )}
        <p className="text-sm font-semibold mt-1" style={{ color: 'var(--color-primary)' }}>
          {item.unitPrice.toLocaleString('vi-VN')}đ / phần
        </p>
      </div>

      {/* Quantity stepper */}
      <div
        className="flex items-center gap-2"
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-pill)',
          padding: '4px 8px',
        }}
      >
        <button
          className="btn-icon"
          style={{ width: 28, height: 28, border: 'none' }}
          onClick={() =>
            item.quantity > 1
              ? updateItem({ id: item.id, quantity: item.quantity - 1 })
              : removeItem(item.id)
          }
        >
          <Minus size={14} />
        </button>
        <span
          className="w-6 text-center font-semibold text-sm"
          style={{ color: 'var(--color-text-primary)' }}
        >
          {item.quantity}
        </span>
        <button
          className="btn-icon"
          style={{ width: 28, height: 28, border: 'none' }}
          onClick={() => updateItem({ id: item.id, quantity: item.quantity + 1 })}
        >
          <Plus size={14} />
        </button>
      </div>

      {/* Line total */}
      <div className="text-right" style={{ minWidth: 90 }}>
        <p className="font-bold" style={{ color: 'var(--color-text-primary)' }}>
          {lineTotal.toLocaleString('vi-VN')}đ
        </p>
      </div>

      {/* Remove */}
      <button
        className="btn-icon"
        style={{ color: 'var(--color-error)', border: 'none' }}
        onClick={() => removeItem(item.id)}
        aria-label="Xóa"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}
