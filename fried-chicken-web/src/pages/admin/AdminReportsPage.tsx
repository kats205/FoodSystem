import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminReportsApi } from '../../api/adminApi';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

type Tab = 'revenue-weekly' | 'revenue-monthly' | 'top-products' | 'top-combos';

export default function AdminReportsPage() {
  const [tab, setTab] = useState<Tab>('revenue-weekly');

  const { data: revenueWeekly = [], isLoading: loadW } = useQuery({
    queryKey: ['report-revenue-weekly'],
    queryFn: () => adminReportsApi.getRevenue({ groupBy: 'day' }),
    enabled: tab === 'revenue-weekly',
  });

  const { data: revenueMonthly = [], isLoading: loadM } = useQuery({
    queryKey: ['report-revenue-monthly'],
    queryFn: () => adminReportsApi.getRevenue({ groupBy: 'month' }),
    enabled: tab === 'revenue-monthly',
  });

  const { data: topProducts = [], isLoading: loadP } = useQuery({
    queryKey: ['report-top-products'],
    queryFn: () => adminReportsApi.getTopItems({ itemType: 'PRODUCT', limit: 10 }),
    enabled: tab === 'top-products',
  });

  const { data: topCombos = [], isLoading: loadC } = useQuery({
    queryKey: ['report-top-combos'],
    queryFn: () => adminReportsApi.getTopItems({ itemType: 'COMBO', limit: 10 }),
    enabled: tab === 'top-combos',
  });

  const isLoading = loadW || loadM || loadP || loadC;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'revenue-weekly', label: '📅 Doanh thu theo ngày' },
    { key: 'revenue-monthly', label: '📆 Doanh thu theo tháng' },
    { key: 'top-products', label: '🍗 Top món ăn' },
    { key: 'top-combos', label: '📦 Top combo' },
  ];

  const RevenueTable = ({ data }: { data: typeof revenueWeekly }) => {
    const max = Math.max(...data.map((r) => r.totalRevenue), 1);
    return (
      <div>
        {data.map((r) => (
          <div key={r.period} className="mb-3">
            <div className="flex justify-between mb-1" style={{ fontSize: '0.875rem' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>{r.period}</span>
              <div style={{ textAlign: 'right' }}>
                <span className="font-bold" style={{ color: 'var(--color-primary)' }}>{r.totalRevenue.toLocaleString('vi-VN')}đ</span>
                <span style={{ color: 'var(--color-text-secondary)', marginLeft: 8 }}>({r.totalOrders} đơn)</span>
              </div>
            </div>
            <div style={{ height: 10, backgroundColor: 'var(--color-canvas-warm)', borderRadius: 50 }}>
              <div
                style={{
                  height: '100%',
                  width: `${(r.totalRevenue / max) * 100}%`,
                  backgroundColor: 'var(--color-primary)',
                  borderRadius: 50,
                  transition: 'width 0.5s ease',
                }}
              />
            </div>
          </div>
        ))}
        {data.length === 0 && <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: '2rem' }}>Chưa có dữ liệu</p>}
      </div>
    );
  };

  const TopItemsTable = ({ data }: { data: typeof topProducts }) => (
    <div className="data-table">
      <table>
        <thead><tr><th>#</th><th>Tên</th><th>Số lượng bán</th><th>Doanh thu</th></tr></thead>
        <tbody>
          {data.map((item, idx) => (
            <tr key={item.itemId}>
              <td>
                <span className="font-bold" style={{ color: idx < 3 ? 'var(--color-secondary)' : 'var(--color-text-secondary)' }}>
                  {idx < 3 ? ['🥇', '🥈', '🥉'][idx] : `#${idx + 1}`}
                </span>
              </td>
              <td className="font-semibold">{item.itemName}</td>
              <td>{item.totalQuantity} phần</td>
              <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>{item.totalRevenue.toLocaleString('vi-VN')}đ</td>
            </tr>
          ))}
          {data.length === 0 && <tr><td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-secondary)' }}>Chưa có dữ liệu</td></tr>}
        </tbody>
      </table>
    </div>
  );

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-primary-dark)' }}>Báo cáo & Thống kê</h1>
      {/* Revenue tab content */}

      {/* Tab navigation */}
      <div className="flex gap-2 mb-6" style={{ borderBottom: '2px solid var(--color-border)', paddingBottom: 0 }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: '10px 16px',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontWeight: tab === t.key ? 700 : 400,
              color: tab === t.key ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              borderBottom: `3px solid ${tab === t.key ? 'var(--color-primary)' : 'transparent'}`,
              marginBottom: -2,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: '1.5rem' }}>
        {isLoading ? <LoadingSpinner /> : (
          <>
            {tab === 'revenue-weekly' && <RevenueTable data={revenueWeekly} />}
            {tab === 'revenue-monthly' && <RevenueTable data={revenueMonthly} />}
            {tab === 'top-products' && <TopItemsTable data={topProducts} />}
            {tab === 'top-combos' && <TopItemsTable data={topCombos} />}
          </>
        )}
      </div>
    </div>
  );
}
