import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { orderApi } from '../../api/orderApi';
import { ratingApi } from '../../api/ratingApi';
import { StarRating } from '../../components/rating/StarRating';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  PENDING_CONFIRMATION: { label: 'Chờ xác nhận', cls: 'badge-pending' },
  CONFIRMED: { label: 'Đã xác nhận', cls: 'badge-confirmed' },
  PREPARING: { label: 'Đang chuẩn bị', cls: 'badge-preparing' },
  COMPLETED: { label: 'Hoàn thành', cls: 'badge-completed' },
  CANCELLED: { label: 'Đã huỷ', cls: 'badge-cancelled' },
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [ratingMap, setRatingMap] = useState<Record<number, number>>({});
  const [submittingRating, setSubmittingRating] = useState<number | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: () => orderApi.getOrder(Number(id)),
    enabled: !!id,
  });

  if (isLoading) return <LoadingSpinner text="Đang tải đơn hàng..." />;
  if (!order) return <div style={{ textAlign: 'center', padding: '4rem' }}><h2>Không tìm thấy đơn hàng</h2></div>;

  const status = STATUS_MAP[order.status] ?? { label: order.status, cls: 'badge-pending' };

  const handleCancel = async () => {
    try {
      await orderApi.cancelOrder(order.id, cancelReason || 'Huỷ bởi khách hàng');
      toast.success('Đã huỷ đơn hàng');
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      setCancelOpen(false);
    } catch {
      toast.error('Không thể huỷ đơn hàng lúc này');
    }
  };

  const handleRate = async (sellableItemId: number, orderItemId: number) => {
    const star = ratingMap[orderItemId];
    if (!star) { toast.error('Vui lòng chọn số sao'); return; }
    setSubmittingRating(orderItemId);
    try {
      await ratingApi.create({ sellableItemId, rating: star });
      toast.success('Cảm ơn bạn đã đánh giá!');
    } catch {
      toast.error('Gửi đánh giá thất bại');
    } finally {
      setSubmittingRating(null);
    }
  };

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* Back */}
      <button
        className="flex items-center gap-1 text-sm mb-6"
        style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer' }}
        onClick={() => navigate('/orders')}
      >
        <ChevronLeft size={16} /> Đơn hàng của tôi
      </button>

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Đơn #{order.id}</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            {new Date(order.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <span className={`badge ${status.cls}`} style={{ fontSize: '0.875rem' }}>{status.label}</span>
      </div>

      {/* Items */}
      <div className="card mb-4" style={{ padding: '1.25rem' }}>
        <h2 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Sản phẩm</h2>
        {order.orderItems?.map((item) => (
          <div key={item.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--color-border)' }}>
            <div className="flex justify-between">
              <div>
                <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{item.snapshotName}</p>
                <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                  {item.unitPrice.toLocaleString('vi-VN')}đ × {item.quantity}
                </p>
              </div>
              <p className="font-bold" style={{ color: 'var(--color-text-primary)' }}>
                {(item.unitPrice * item.quantity).toLocaleString('vi-VN')}đ
              </p>
            </div>

            {/* Rating for completed orders */}
            {order.status === 'COMPLETED' && item.sellableItemId && (
              <div className="flex items-center gap-3 mt-2">
                <StarRating
                  value={ratingMap[item.id] ?? 0}
                  onChange={(star) => setRatingMap((prev) => ({ ...prev, [item.id]: star }))}
                  size={18}
                />
                <button
                  className="btn-secondary btn-sm"
                  disabled={submittingRating === item.id}
                  onClick={() => handleRate(item.sellableItemId!, item.id)}
                >
                  {submittingRating === item.id ? '...' : 'Gửi đánh giá'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Amounts */}
      <div className="card mb-4" style={{ padding: '1.25rem' }}>
        <h2 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>Thanh toán</h2>
        {[
          { label: 'Tạm tính', value: order.subtotal },
          order.discountAmount > 0 && { label: 'Giảm giá', value: -order.discountAmount },
          order.shippingFee > 0 && { label: 'Phí giao hàng', value: order.shippingFee },
        ].filter(Boolean).map((row) => {
          if (!row) return null;
          const { label, value } = row as { label: string; value: number };
          return (
            <div key={label} className="flex justify-between" style={{ padding: '6px 0', borderBottom: '1px solid var(--color-border)' }}>
              <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>{label}</span>
              <span style={{ color: 'var(--color-text-primary)', fontWeight: 500, fontSize: '0.875rem' }}>
                {value.toLocaleString('vi-VN')}đ
              </span>
            </div>
          );
        })}
        <div className="flex justify-between mt-3">
          <span className="font-bold">Tổng cộng</span>
          <span className="font-bold text-xl" style={{ color: 'var(--color-primary)' }}>
            {order.finalAmount.toLocaleString('vi-VN')}đ
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {order.status === 'PENDING_CONFIRMATION' && (
          <button className="btn-danger" onClick={() => setCancelOpen(true)}>Huỷ đơn hàng</button>
        )}
        {order.paymentId && (
          <button
            className="btn-secondary flex items-center gap-2"
            onClick={() => navigate(`/payment/${order.id}`)}
          >
            <CreditCard size={16} /> Xem thông tin thanh toán
          </button>
        )}
      </div>

      {/* Cancel modal */}
      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Xác nhận huỷ đơn">
        <p className="text-sm mb-4" style={{ color: 'var(--color-text-secondary)' }}>
          Bạn có chắc chắn muốn huỷ đơn hàng #{order.id} không?
        </p>
        <div className="mb-4">
          <label className="form-label">Lý do huỷ (tuỳ chọn)</label>
          <input
            className="form-input"
            placeholder="Nhập lý do..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
        <div className="flex gap-3 justify-end">
          <button className="btn-secondary" onClick={() => setCancelOpen(false)}>Quay lại</button>
          <button className="btn-danger" onClick={handleCancel}>Xác nhận huỷ</button>
        </div>
      </Modal>
    </div>
  );
}
