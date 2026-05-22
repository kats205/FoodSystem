import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { adminOrdersApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AdminTablePagination, TableFillerRows } from '../../components/common/AdminPagination';
import { useAdminPagination } from '../../components/common/useAdminPagination';
import { RefreshButton } from '../../components/common/RefreshButton';

const STATUS_OPTS = ['', 'PENDING_CONFIRMATION', 'CONFIRMED', 'PREPARING', 'READY', 'DELIVERING', 'COMPLETED', 'CANCELLED'];
const STATUS_LABELS: Record<string, string> = {
  PENDING_CONFIRMATION: 'Chờ xác nhận', CONFIRMED: 'Đã xác nhận', PREPARING: 'Đang chuẩn bị',
  READY: 'Sẵn sàng', DELIVERING: 'Đang giao', COMPLETED: 'Hoàn thành', CANCELLED: 'Đã huỷ',
};
const STATUS_CLS: Record<string, string> = {
  PENDING_CONFIRMATION: 'badge-pending', CONFIRMED: 'badge-confirmed', PREPARING: 'badge-preparing',
  COMPLETED: 'badge-completed', CANCELLED: 'badge-cancelled',
};

export default function AdminOrdersPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders', statusFilter, typeFilter],
    queryFn: () => adminOrdersApi.getAll({
      status: statusFilter || undefined,
      orderType: typeFilter || undefined,
    }),
  });

  const { page, setPage, totalPages, pageItems: paginated, fillerRows, hasPagination } = useAdminPagination(orders);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Quản lý đơn hàng</h1>
        <RefreshButton queryKeys={[['admin-orders', statusFilter, typeFilter]]} />
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        <select
          className="form-input"
          style={{ width: 200 }}
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        >
          <option value="">Tất cả trạng thái</option>
          {STATUS_OPTS.filter(Boolean).map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s] ?? s}</option>
          ))}
        </select>
        <select
          className="form-input"
          style={{ width: 180 }}
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
        >
          <option value="">Tất cả hình thức</option>
          <option value="DELIVERY">Giao tận nơi</option>
          <option value="PICKUP">Nhận tại cửa hàng</option>
        </select>
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <>
          <div className="data-table">
            <table>
              <thead>
                <tr>
                  <th>#ID</th>
                  <th>Trạng thái</th>
                  <th>Hình thức</th>
                  <th>Tổng tiền</th>
                  <th>Ngày đặt</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((o) => (
                  <tr key={o.id} onClick={() => navigate(`/admin/orders/${o.id}`)} style={{ cursor: 'pointer' }}>
                    <td className="font-semibold" style={{ color: 'var(--color-text-secondary)' }}>#{o.id}</td>
                    <td><span className={`badge ${STATUS_CLS[o.status] ?? 'badge-pending'}`}>{STATUS_LABELS[o.status] ?? o.status}</span></td>
                    <td>{o.orderType === 'DELIVERY' ? 'Giao tận nơi' : 'Nhận tại cửa hàng'}</td>
                    <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>{o.finalAmount.toLocaleString('vi-VN')}đ</td>
                    <td style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                      {new Date(o.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td><ChevronRight size={16} style={{ color: 'var(--color-text-secondary)' }} /></td>
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-secondary)' }}>Không có đơn hàng</td></tr>
                )}
                <TableFillerRows count={fillerRows} colSpan={6} />
              </tbody>
            </table>
          </div>
          {hasPagination && <AdminTablePagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
