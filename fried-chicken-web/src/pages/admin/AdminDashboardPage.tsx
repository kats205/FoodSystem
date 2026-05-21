import { useQuery } from '@tanstack/react-query';
import { ShoppingBag, DollarSign, Clock, Users } from 'lucide-react';
import { adminOrdersApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Link } from 'react-router-dom';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}

function StatCard({ icon, label, value, sub, accent }: StatCardProps) {
  return (
    <div
      className="card flex items-start gap-4"
      style={{
        padding: '1.5rem',
        borderLeft: accent ? '4px solid var(--color-primary)' : '4px solid var(--color-secondary)',
      }}
    >
      <div
        className="flex items-center justify-center rounded-xl flex-shrink-0"
        style={{ width: 48, height: 48, backgroundColor: accent ? 'rgba(220,38,38,0.1)' : 'rgba(217,119,6,0.1)' }}
      >
        <span style={{ color: accent ? 'var(--color-primary)' : 'var(--color-secondary)' }}>{icon}</span>
      </div>
      <div>
        <p className="text-sm font-medium" style={{ color: 'var(--color-text-secondary)' }}>{label}</p>
        <p className="text-2xl font-bold mt-0.5" style={{ color: 'var(--color-text-primary)' }}>{value}</p>
        {sub && <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>{sub}</p>}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => adminOrdersApi.getAll(),
  });

  if (isLoading) return <LoadingSpinner text="Đang tải dashboard..." />;

  const today = new Date().toDateString();
  const todayOrders = orders.filter((o) => new Date(o.createdAt).toDateString() === today);
  const todayRevenue = todayOrders.filter((o) => o.status === 'COMPLETED').reduce((s, o) => s + o.finalAmount, 0);
  const pendingOrders = orders.filter((o) => o.status === 'PENDING_CONFIRMATION').length;
  const uniqueUsers = new Set(orders.map((o) => o.userId)).size;

  const quickLinks = [
    { to: '/admin/orders', label: '📋 Đơn hàng', desc: 'Xem & cập nhật trạng thái' },
    { to: '/admin/categories', label: '🗂 Danh mục', desc: 'Quản lý danh mục' },
    { to: '/admin/products', label: '🍗 Món ăn', desc: 'Thêm/sửa món ăn' },
    { to: '/admin/combos', label: '📦 Combo', desc: 'Quản lý combo' },
    { to: '/admin/vouchers', label: '🎟 Voucher', desc: 'Mã giảm giá' },
    { to: '/admin/delivery-zones', label: '🚚 Khu vực giao hàng', desc: 'Phí ship theo vùng' },
    { to: '/admin/users', label: '👥 Người dùng', desc: 'Quản lý tài khoản' },
    { to: '/admin/reports', label: '📊 Báo cáo', desc: 'Doanh thu & thống kê' },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-primary-dark)' }}>
        Dashboard
      </h1>

      {/* Stat cards */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard icon={<ShoppingBag size={22} />} label="Đơn hôm nay" value={todayOrders.length} accent />
        <StatCard icon={<DollarSign size={22} />} label="Doanh thu hôm nay" value={`${todayRevenue.toLocaleString('vi-VN')}đ`} sub="Đơn đã hoàn thành" accent />
        <StatCard icon={<Clock size={22} />} label="Chờ xác nhận" value={pendingOrders} sub="Cần xử lý ngay" />
        <StatCard icon={<Users size={22} />} label="Khách đặt hàng" value={uniqueUsers} sub="Tổng số" />
      </div>

      {/* Quick links */}
      <h2 className="font-bold text-lg mb-4" style={{ color: 'var(--color-text-primary)' }}>Truy cập nhanh</h2>
      <div className="grid grid-cols-4 gap-3">
        {quickLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="card transition-all"
            style={{ padding: '1rem 1.25rem', textDecoration: 'none' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-float)'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-card)'; }}
          >
            <p className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>{link.label}</p>
            <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>{link.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
