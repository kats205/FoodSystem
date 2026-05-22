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
