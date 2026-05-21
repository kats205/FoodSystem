import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import { adminOrdersApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Modal } from '../../components/common/Modal';

// DELIVERY: CONFIRMED → PREPARING → DELIVERING → COMPLETED
// DINE_IN:  PENDING_CONFIRMATION → PREPARING → READY → COMPLETED
const STATUS_FLOW_DELIVERY = ['CONFIRMED', 'PREPARING', 'DELIVERING', 'COMPLETED'];
const STATUS_FLOW_DINE_IN  = ['PENDING_CONFIRMATION', 'PREPARING', 'READY', 'COMPLETED'];

const STATUS_LABELS: Record<string, string> = {
  PENDING_CONFIRMATION: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', PREPARING: 'Đang chuẩn bị',
  READY: 'Sẵn sàng', DELIVERING: 'Đang giao', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã huỷ',
};
const STATUS_CLS: Record<string, string> = {
  PENDING_CONFIRMATION: 'badge-pending', CONFIRMED: 'badge-confirmed', PREPARING: 'badge-preparing',
  COMPLETED: 'badge-completed', CANCELLED: 'badge-cancelled',
};

function formatOrderType(orderType: string) {
  return orderType === 'DELIVERY' ? 'Giao tận nơi' : 'Nhận tại cửa hàng';
}

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [payOpen, setPayOpen] = useState(false);
  const [txCode, setTxCode] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: () => adminOrdersApi.getById(Number(id)),
    enabled: !!id,
  });

  if (isLoading) return <LoadingSpinner text="Đang tải..." />;
  if (!order) return <div style={{ padding: '2rem' }}>Không tìm thấy đơn hàng</div>;

  const isDelivery = order.orderType === 'DELIVERY';
  const statusFlow = isDelivery ? STATUS_FLOW_DELIVERY : STATUS_FLOW_DINE_IN;
  const curIdx = statusFlow.indexOf(order.status);
  const nextStatus = curIdx >= 0 && curIdx < statusFlow.length - 1 ? statusFlow[curIdx + 1] : null;


  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin-order', id] });
    qc.invalidateQueries({ queryKey: ['admin-orders'] });
  };

  const handleAdvance = async () => {
    if (!nextStatus) return;
    try {
      await adminOrdersApi.updateStatus(order.id, nextStatus);
      toast.success(`Đã cập nhật: ${STATUS_LABELS[nextStatus]}`);
      invalidate();
    } catch { toast.error('Cập nhật thất bại'); }
  };

  const handleConfirmPay = async () => {
    if (!order.paymentId) return;
    try {
      await adminOrdersApi.confirmPayment(order.paymentId, txCode || undefined);
      toast.success('Đã xác nhận thanh toán');
      setPayOpen(false);
      invalidate();
    } catch { toast.error('Xác nhận thất bại'); }
  };

  const handleCancel = async () => {
    try {
      await adminOrdersApi.cancel(order.id, cancelReason || 'Huỷ bởi admin');
      toast.success('Đã huỷ đơn hàng');
      setCancelOpen(false);
      invalidate();
    } catch { toast.error('Huỷ thất bại'); }
  };

  return (
    <div>
      <button
        className="flex items-center gap-1 text-sm mb-6"
        style={{ background: 'none', border: 'none', color: 'var(--color-primary)', cursor: 'pointer' }}
        onClick={() => navigate('/admin/orders')}
      >
        <ChevronLeft size={16} /> Danh sách đơn hàng
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Đơn #{order.id}</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            {new Date(order.createdAt).toLocaleString('vi-VN')} · Hình thức đặt hàng: {formatOrderType(order.orderType)}
          </p>
        </div>
        <span className={`badge ${STATUS_CLS[order.status] ?? 'badge-pending'}`} style={{ fontSize: '0.9rem' }}>
          {STATUS_LABELS[order.status] ?? order.status}
        </span>
      </div>

      {/* Order items */}
      <div className="card mb-4" style={{ padding: '1.25rem' }}>
        <h2 className="font-bold mb-3">Sản phẩm</h2>
        {order.items?.map((item) => (
          <div key={item.id} className="flex justify-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--color-border)' }}>
            <div>
              <p className="font-semibold">{item.itemNameSnapshot}</p>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>{item.unitPriceSnapshot.toLocaleString('vi-VN')}đ × {item.quantity}</p>
            </div>
            <p className="font-bold">{(item.lineTotal ?? item.unitPriceSnapshot * item.quantity).toLocaleString('vi-VN')}đ</p>
          </div>
        ))}
      </div>

      {/* Amounts + delivery */}
      <div className="card mb-4" style={{ padding: '1.25rem' }}>
        <h2 className="font-bold mb-3">Thanh toán</h2>
        {[
          { label: 'Tạm tính', value: order.subtotal },
          order.discountAmount > 0 && { label: 'Giảm giá', value: -order.discountAmount },
          order.shippingFee > 0 && { label: 'Phí giao hàng', value: order.shippingFee },
        ].filter(Boolean).map((row) => {
          if (!row) return null;
          const { label, value } = row as { label: string; value: number };
          return (
            <div key={label} className="flex justify-between" style={{ padding: '6px 0', borderBottom: '1px solid var(--color-border)', fontSize: '0.875rem' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>{label}</span>
              <span>{value.toLocaleString('vi-VN')}đ</span>
            </div>
          );
        })}
        <div className="flex justify-between mt-3">
          <span className="font-bold">Tổng cộng</span>
          <span className="font-bold text-xl" style={{ color: 'var(--color-primary)' }}>{order.finalAmount.toLocaleString('vi-VN')}đ</span>
        </div>
        {order.deliveryAddress && (
          <p className="text-sm mt-3" style={{ color: 'var(--color-text-secondary)' }}>
            📍 {order.deliveryAddress}
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3 flex-wrap">
        {nextStatus && order.status !== 'CANCELLED' && (
          <button className="btn-primary" onClick={handleAdvance}>
            Chuyển sang: {STATUS_LABELS[nextStatus]}
          </button>
        )}
        {/* Xác nhận thanh toán: CHỈ dành cho DINE_IN (thanh toán tại quầy) */}
        {/* DELIVERY đã được SePay xác nhận tự động qua webhook */}
        {!isDelivery && order.paymentId && order.status !== 'CANCELLED' && (
          <button className="btn-secondary" onClick={() => setPayOpen(true)}>Xác nhận thanh toán</button>
        )}
        {isDelivery && order.paymentStatus === 'PAID' && (
          <span
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '6px 14px', borderRadius: 8,
              background: 'rgba(22, 163, 74, 0.1)',
              color: '#16a34a', fontSize: '0.85rem', fontWeight: 600,
            }}
          >
            ✅ Thanh toán tự động qua SePay
          </span>
        )}
        {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
          <button className="btn-danger" onClick={() => setCancelOpen(true)}>Huỷ đơn hàng</button>
        )}
      </div>


      {/* Confirm Payment Modal */}
      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Xác nhận thanh toán">
        <div className="mb-4">
          <label className="form-label">Mã giao dịch (tuỳ chọn)</label>
          <input className="form-input" placeholder="VD: FT12345678" value={txCode} onChange={(e) => setTxCode(e.target.value)} />
        </div>
        <div className="flex gap-3 justify-end">
          <button className="btn-secondary" onClick={() => setPayOpen(false)}>Huỷ</button>
          <button className="btn-primary" onClick={handleConfirmPay}>Xác nhận</button>
        </div>
      </Modal>

      {/* Cancel Modal */}
      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Huỷ đơn hàng">
        <div className="mb-4">
          <label className="form-label">Lý do huỷ</label>
          <input className="form-input" placeholder="Nhập lý do..." value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
        </div>
        <div className="flex gap-3 justify-end">
          <button className="btn-secondary" onClick={() => setCancelOpen(false)}>Quay lại</button>
          <button className="btn-danger" onClick={handleCancel}>Xác nhận huỷ</button>
        </div>
      </Modal>
    </div>
  );
}
