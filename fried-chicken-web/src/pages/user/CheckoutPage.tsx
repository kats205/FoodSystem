import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Store } from 'lucide-react';
import { toast } from 'sonner';
import { orderApi } from '../../api/orderApi';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { DeliveryZoneSelect } from '../../components/checkout/DeliveryZoneSelect';
import { VoucherInput } from '../../components/checkout/VoucherInput';
import { OrderSummary } from '../../components/checkout/OrderSummary';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';
import type { DeliveryZone, VoucherValidateResponse } from '../../types';

type OrderType = 'DELIVERY' | 'PICKUP';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, isLoading } = useCart();
  const { user } = useAuth();
  
  const [orderType, setOrderType] = useState<OrderType>('DELIVERY');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone | null>(null);
  const [address, setAddress] = useState(user?.defaultAddress ?? '');
  const [voucher, setVoucher] = useState<VoucherValidateResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Strip zone name from the address field when zone changes
  const handleZoneSelect = (zone: DeliveryZone) => {
    setDeliveryZone(zone);
    setAddress((prev) => {
      // Remove trailing zone name variants (e.g. ", Thủ Đức" or "Thủ Đức")
      const stripped = prev
        .replace(new RegExp(`,?\\s*${zone.name}\\s*$`, 'i'), '')
        .trim();
      return stripped;
    });
  };

  if (isLoading) return <LoadingSpinner text="Đang tải..." />;
  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        title="Giỏ hàng trống"
        description="Vui lòng thêm sản phẩm trước khi đặt hàng"
        action={<button className="btn-primary" onClick={() => navigate('/menu')}>Đi đến thực đơn</button>}
      />
    );
  }

  const subtotal = cart.subtotal ?? 0;
  const discount = voucher?.discountAmount ?? 0;
  const shippingFee = orderType === 'DELIVERY'
    ? (voucher?.shippingFeeAfterDiscount ?? deliveryZone?.shippingFee ?? 0)
    : 0;

  useEffect(() => {
    setVoucher(null);
  }, [orderType, deliveryZone?.id]);

  const handleSubmit = async () => {
    if (orderType === 'DELIVERY' && !address.trim()) {
      toast.error('Vui lòng nhập địa chỉ giao hàng');
      return;
    }
    if (orderType === 'DELIVERY' && !deliveryZone) {
      toast.error('Vui lòng chọn khu vực giao hàng');
      return;
    }

    setSubmitting(true);
    try {
      // Build full address: user's street address + zone name appended
      const streetAddress = address.trim();
      const fullAddress = deliveryZone && !streetAddress.toLowerCase().includes(deliveryZone.name.toLowerCase())
        ? `${streetAddress}, ${deliveryZone.name}`
        : streetAddress;
      const order = await orderApi.checkout({
        orderType,
        deliveryZoneId: orderType === 'DELIVERY' ? deliveryZone!.id : undefined,
        deliveryAddress: orderType === 'DELIVERY' ? fullAddress : undefined,
        voucherCode: voucher?.code,
      });
      navigate(order.orderType === 'DELIVERY' ? `/payment/${order.id}` : `/orders/${order.id}`);
    } catch (err: unknown) {
      const data = (err as { response?: { data?: unknown } }).response?.data;
      let msg = 'Đặt hàng thất bại, vui lòng thử lại';
      if (typeof data === 'string') msg = data;
      else if (data && typeof data === 'object' && 'title' in data) msg = (data as { title: string }).title;
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <h1 className="text-2xl font-bold mb-8" style={{ color: 'var(--color-primary-dark)' }}>
        Xác nhận đặt hàng
      </h1>

      <div className="flex gap-8" style={{ alignItems: 'flex-start' }}>
        {/* Left: form */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Order type */}
          <div>
            <p className="form-label mb-3">Hình thức nhận hàng</p>
            <div className="flex gap-3">
              {([
                { type: 'DELIVERY', icon: Truck, label: 'Giao hàng tận nơi' },
                { type: 'PICKUP', icon: Store, label: 'Đến lấy tại cửa hàng' },
              ] as const).map(({ type, icon: Icon, label }) => (
                <button
                  key={type}
                  id={`order-type-${type.toLowerCase()}`}
                  className="flex-1 flex flex-col items-center gap-2 transition-all"
                  onClick={() => setOrderType(type)}
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-card)',
                    border: '2px solid',
                    borderColor: orderType === type ? 'var(--color-primary)' : 'var(--color-border)',
                    backgroundColor: orderType === type ? 'rgba(220, 38, 38, 0.05)' : 'var(--color-surface)',
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={24} style={{ color: orderType === type ? 'var(--color-primary)' : 'var(--color-text-secondary)' }} />
                  <span
                    className="text-sm font-semibold"
                    style={{ color: orderType === type ? 'var(--color-primary)' : 'var(--color-text-primary)' }}
                  >
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Delivery zone + address */}
          {orderType === 'DELIVERY' && (
            <>
              <DeliveryZoneSelect selected={deliveryZone} onSelect={handleZoneSelect} />
              <div>
                <label htmlFor="checkout-address" className="form-label">Địa chỉ giao hàng</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="checkout-address"
                    type="text"
                    className="form-input"
                    placeholder="Số nhà, đường, phường/xã..."
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    style={{ paddingRight: deliveryZone ? `${deliveryZone.name.length * 9 + 20}px` : undefined }}
                  />
                  {deliveryZone && (
                    <span
                      style={{
                        position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                        fontSize: '0.85rem', color: 'var(--color-text-secondary)',
                        pointerEvents: 'none', whiteSpace: 'nowrap',
                      }}
                    >
                      , {deliveryZone.name}
                    </span>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Voucher */}
          <VoucherInput
            orderType={orderType}
            deliveryZoneId={deliveryZone?.id}
            onApply={setVoucher}
          />

          {/* Submit */}
          <button
            id="checkout-submit-btn"
            className="btn-primary w-full"
            onClick={handleSubmit}
            disabled={submitting}
            style={{ opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? 'Đang đặt hàng...' : 'Đặt hàng ngay'}
          </button>
        </div>

        {/* Right: summary */}
        <div style={{ width: 300, flexShrink: 0 }}>
          <OrderSummary subtotal={subtotal} discount={discount} shippingFee={shippingFee} />
          <p className="text-xs mt-3 text-center" style={{ color: 'var(--color-text-secondary)' }}>
            Tổng tiền cuối cùng sẽ được xác nhận bởi hệ thống
          </p>
        </div>
      </div>
    </div>
  );
}
