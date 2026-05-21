import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, PackageSearch } from 'lucide-react';
import { orderApi } from '../../api/orderApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { EmptyState } from '../../components/common/EmptyState';

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', cls: 'badge-pending' },
  PENDING_CONFIRMATION: { label: 'Chờ xác nhận', cls: 'badge-pending' },
  CONFIRMED: { label: 'Đã xác nhận', cls: 'badge-confirmed' },
  PREPARING: { label: 'Đang chuẩn bị', cls: 'badge-preparing' },
  COMPLETED: { label: 'Hoàn thành', cls: 'badge-completed' },
  CANCELLED: { label: 'Đã huỷ', cls: 'badge-cancelled' },
};

export default function OrdersPage() {
  const navigate = useNavigate();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: orderApi.getMyOrders,
  });

  if (isLoading) return <LoadingSpinner text="Đang tải đơn hàng..." />;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-primary-dark)' }}>Đơn hàng của tôi</h1>

      {orders.length === 0 ? (
        <EmptyState
          icon={<PackageSearch size={48} strokeWidth={1.5} />}
          title="Chưa có đơn hàng nào"
          description="Đặt hàng ngay để thưởng thức gà rán thơm ngon!"
          action={<button className="btn-primary" onClick={() => navigate('/menu')}>Đặt hàng ngay</button>}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => {
            const isExpired = order.status === 'PENDING_PAYMENT' && new Date().getTime() - new Date(order.createdAt).getTime() > 10 * 60 * 1000;
            const displayStatus = isExpired ? 'CANCELLED' : order.status;
            const status = STATUS_MAP[displayStatus] ?? { label: displayStatus, cls: 'badge-pending' };
            return (
              <div
                key={order.id}
                className="card flex items-center gap-4 cursor-pointer transition-all"
                style={{ padding: '1rem 1.25rem' }}
                onClick={() => navigate(`/orders/${order.id}`)}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-float)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-card)'; }}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-bold text-sm" style={{ color: 'var(--color-text-secondary)' }}>#{order.id}</span>
                    <span className={`badge ${status.cls}`}>{status.label}</span>
                  </div>
                  <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    {new Date(order.createdAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    {' · '}
                    {order.orderType === 'DELIVERY' ? 'Giao hàng' : 'Tự lấy'}
                  </p>
                </div>
                <p className="font-bold" style={{ color: 'var(--color-primary)' }}>
                  {order.finalAmount.toLocaleString('vi-VN')}đ
                </p>
                <ChevronRight size={18} style={{ color: 'var(--color-text-secondary)' }} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
