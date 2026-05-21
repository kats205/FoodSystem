interface OrderSummaryProps {
  subtotal: number;
  discount: number;
  shippingFee: number;
}

export function OrderSummary({ subtotal, discount, shippingFee }: OrderSummaryProps) {
  const total = subtotal - discount + shippingFee;

  const Row = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
    <div className="flex justify-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
      <span style={{ color: bold ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', fontWeight: bold ? 700 : 400, fontSize: bold ? '1rem' : '0.875rem' }}>
        {label}
      </span>
      <span style={{ color: bold ? 'var(--color-primary)' : 'var(--color-text-primary)', fontWeight: bold ? 700 : 500, fontSize: bold ? '1.1rem' : '0.875rem' }}>
        {value}
      </span>
    </div>
  );

  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <h3 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Tóm tắt đơn hàng</h3>
      <Row label="Tạm tính" value={`${subtotal.toLocaleString('vi-VN')}đ`} />
      {discount > 0 && <Row label="Giảm giá" value={`-${discount.toLocaleString('vi-VN')}đ`} />}
      {shippingFee > 0 && <Row label="Phí giao hàng" value={`${shippingFee.toLocaleString('vi-VN')}đ`} />}
      <div className="flex justify-between mt-3">
        <span className="font-bold text-base" style={{ color: 'var(--color-text-primary)' }}>Tổng cộng</span>
        <span className="font-bold text-xl" style={{ color: 'var(--color-primary)' }}>
          {total.toLocaleString('vi-VN')}đ
        </span>
      </div>
    </div>
  );
}
