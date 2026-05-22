import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminReportsApi } from '../../api/adminApi';
import { AdminTablePagination, TableFillerRows } from '../../components/common/AdminPagination';
import { useAdminPagination } from '../../components/common/useAdminPagination';
import { RefreshButton } from '../../components/common/RefreshButton';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import type { RevenueReport, TopSellingItem } from '../../types';

type Tab = 'revenue-weekly' | 'revenue-monthly' | 'top-products' | 'top-combos';
type ChartPoint = { label: string; value: number; secondary?: number };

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
    queryFn: () => adminReportsApi.getTopItems({ itemType: 'PRODUCT_VARIANT', limit: 10 }),
    enabled: tab === 'top-products',
  });

  const { data: topCombos = [], isLoading: loadC } = useQuery({
    queryKey: ['report-top-combos'],
    queryFn: () => adminReportsApi.getTopItems({ itemType: 'COMBO', limit: 10 }),
    enabled: tab === 'top-combos',
  });

  const isLoading = loadW || loadM || loadP || loadC;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'revenue-weekly', label: 'Doanh thu theo ngày' },
    { key: 'revenue-monthly', label: 'Doanh thu theo tháng' },
    { key: 'top-products', label: 'Top món ăn' },
    { key: 'top-combos', label: 'Top combo' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-primary-dark)' }}>Báo cáo &amp; Thống kê</h1>
        <RefreshButton queryKeys={[['report-revenue-weekly'], ['report-revenue-monthly'], ['report-top-products'], ['report-top-combos']]} />
      </div>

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
            {tab === 'revenue-weekly' && <RevenueReportView data={revenueWeekly} />}
            {tab === 'revenue-monthly' && <RevenueReportView data={revenueMonthly} />}
            {tab === 'top-products' && <TopItemsReportView data={topProducts} />}
            {tab === 'top-combos' && <TopItemsReportView data={topCombos} />}
          </>
        )}
      </div>
    </div>
  );
}

function RevenueReportView({ data }: { data: RevenueReport[] }) {
  const points: ChartPoint[] = data.map((row) => ({
    label: row.period,
    value: row.totalRevenue,
    secondary: row.totalOrders,
  }));

  if (data.length === 0) {
    return <EmptyReport text="Chưa có dữ liệu doanh thu trong khoảng thời gian này." />;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <BarChart title="Hiệu suất doanh thu" points={points} valueFormatter={formatCurrency} />
        <LineChart title="Xu hướng doanh thu" points={points} valueFormatter={formatCurrency} />
      </div>
      <RevenueTable data={data} />
    </div>
  );
}

function TopItemsReportView({ data }: { data: TopSellingItem[] }) {
  const points: ChartPoint[] = data.map((item) => ({
    label: item.itemName,
    value: item.totalQuantitySold ?? item.totalQuantity ?? 0,
    secondary: item.totalRevenue,
  }));

  if (data.length === 0) {
    return <EmptyReport text="Chưa có dữ liệu bán hàng." />;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <HorizontalBarChart title="Hiệu suất số lượng bán" points={points} valueFormatter={(value) => value.toLocaleString('vi-VN')} />
        <DonutChart title="Tỷ trọng doanh thu" points={points.map((p) => ({ ...p, value: p.secondary ?? 0 }))} valueFormatter={formatCurrency} />
      </div>
      <TopItemsTable data={data} />
    </div>
  );
}

function BarChart({ title, points, valueFormatter }: { title: string; points: ChartPoint[]; valueFormatter: (value: number) => string }) {
  const max = Math.max(...points.map((p) => p.value), 1);

  return (
    <ChartPanel title={title}>
      <div className="flex items-end gap-3" style={{ height: 180, paddingTop: 12 }}>
        {points.map((point) => {
          const height = Math.max(8, (point.value / max) * 150);
          return (
            <div key={point.label} className="flex flex-col items-center gap-2" style={{ flex: 1, minWidth: 36 }}>
              <div title={`${point.label}: ${valueFormatter(point.value)}`} style={{ width: '100%', height, maxWidth: 42, borderRadius: '6px 6px 2px 2px', background: 'var(--color-primary)' }} />
              <span className="text-xs" style={{ color: 'var(--color-text-secondary)', textAlign: 'center' }}>{shortLabel(point.label)}</span>
            </div>
          );
        })}
      </div>
    </ChartPanel>
  );
}

function LineChart({ title, points, valueFormatter }: { title: string; points: ChartPoint[]; valueFormatter: (value: number) => string }) {
  const max = Math.max(...points.map((p) => p.value), 1);
  const width = 320;
  const height = 170;
  const plot = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : (index / (points.length - 1)) * width;
    const y = height - (point.value / max) * 140 - 15;
    return { ...point, x, y };
  });
  const path = plot.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <ChartPanel title={title}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 180, display: 'block' }}>
        <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {plot.map((point) => (
          <circle key={point.label} cx={point.x} cy={point.y} r="5" fill="var(--color-surface)" stroke="var(--color-primary)" strokeWidth="3">
            <title>{`${point.label}: ${valueFormatter(point.value)}`}</title>
          </circle>
        ))}
      </svg>
    </ChartPanel>
  );
}

function HorizontalBarChart({ title, points, valueFormatter }: { title: string; points: ChartPoint[]; valueFormatter: (value: number) => string }) {
  const max = Math.max(...points.map((p) => p.value), 1);

  return (
    <ChartPanel title={title}>
      <div className="flex flex-col gap-3">
        {points.slice(0, 8).map((point) => (
          <div key={point.label}>
            <div className="flex justify-between text-xs mb-1" style={{ color: 'var(--color-text-secondary)' }}>
              <span style={{ maxWidth: '70%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{point.label}</span>
              <span>{valueFormatter(point.value)}</span>
            </div>
            <div style={{ height: 10, borderRadius: 999, background: '#fee2e2', overflow: 'hidden' }}>
              <div style={{ width: `${Math.max(4, (point.value / max) * 100)}%`, height: '100%', borderRadius: 999, background: 'var(--color-primary)' }} />
            </div>
          </div>
        ))}
      </div>
    </ChartPanel>
  );
}

function DonutChart({ title, points, valueFormatter }: { title: string; points: ChartPoint[]; valueFormatter: (value: number) => string }) {
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const colors = ['#dc2626', '#f59e0b', '#16a34a', '#2563eb', '#7c3aed', '#db2777', '#0f766e', '#64748b'];
  const segments = points.slice(0, 8).reduce<Array<ChartPoint & { percent: number; offset: number }>>((acc, point) => {
    const previous = acc.length === 0 ? 25 : acc[acc.length - 1].offset - acc[acc.length - 1].percent;
    const percent = total > 0 ? (point.value / total) * 100 : 0;
    acc.push({ ...point, percent, offset: previous });
    return acc;
  }, []);

  return (
    <ChartPanel title={title}>
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 42 42" style={{ width: 150, height: 150, flex: '0 0 150px' }}>
          <circle cx="21" cy="21" r="15.9" fill="transparent" stroke="#f3f4f6" strokeWidth="8" />
          {segments.map((point, index) => {
            const dash = `${point.percent} ${100 - point.percent}`;
            return (
              <circle
                key={point.label}
                cx="21"
                cy="21"
                r="15.9"
                fill="transparent"
                stroke={colors[index % colors.length]}
                strokeWidth="8"
                strokeDasharray={dash}
                strokeDashoffset={point.offset}
              >
                <title>{`${point.label}: ${valueFormatter(point.value)}`}</title>
              </circle>
            );
          })}
          <text x="21" y="20" textAnchor="middle" style={{ fontSize: 4, fontWeight: 700, fill: 'var(--color-text-primary)' }}>{points.length}</text>
          <text x="21" y="25" textAnchor="middle" style={{ fontSize: 3, fill: 'var(--color-text-secondary)' }}>mục</text>
        </svg>
        <div className="flex flex-col gap-2" style={{ minWidth: 0 }}>
          {points.slice(0, 6).map((point, index) => (
            <div key={point.label} className="flex items-center gap-2 text-xs">
              <span style={{ width: 10, height: 10, borderRadius: 999, background: colors[index % colors.length], flex: '0 0 10px' }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{point.label}</span>
            </div>
          ))}
        </div>
      </div>
    </ChartPanel>
  );
}

function ChartPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ border: '1px solid var(--color-border)', borderRadius: 8, padding: '1rem', minWidth: 0 }}>
      <h2 className="font-bold mb-3" style={{ color: 'var(--color-text-primary)' }}>{title}</h2>
      {children}
    </div>
  );
}

function RevenueTable({ data }: { data: RevenueReport[] }) {
  const { page, setPage, totalPages, pageItems, fillerRows, hasPagination } = useAdminPagination(data);
  const totalRevenue = data.reduce((sum, row) => sum + row.totalRevenue, 0);
  const totalOrders = data.reduce((sum, row) => sum + row.totalOrders, 0);

  return (
    <div className="data-table" style={{ minHeight: 0 }}>
      <table>
        <thead>
          <tr>
            <th>Kỳ</th>
            <th>Số đơn</th>
            <th>Doanh thu</th>
          </tr>
        </thead>
        <tbody>
          {pageItems.map((row) => (
            <tr key={row.period}>
              <td className="font-semibold">{row.period}</td>
              <td>{row.totalOrders.toLocaleString('vi-VN')}</td>
              <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>
                {formatCurrency(row.totalRevenue)}
              </td>
            </tr>
          ))}
          <TableFillerRows count={fillerRows} colSpan={3} />
          <tr>
            <td className="font-bold">Tổng</td>
            <td className="font-bold">{totalOrders.toLocaleString('vi-VN')}</td>
            <td className="font-bold" style={{ color: 'var(--color-primary)' }}>{formatCurrency(totalRevenue)}</td>
          </tr>
        </tbody>
      </table>
      {hasPagination && <AdminTablePagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  );
}

function TopItemsTable({ data }: { data: TopSellingItem[] }) {
  const { page, setPage, totalPages, pageItems, itemsPerPage, fillerRows, hasPagination } = useAdminPagination(data);

  return (
    <div className="data-table" style={{ minHeight: 0 }}>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Tên món</th>
            <th>Loại</th>
            <th>Số lượng</th>
            <th>Doanh thu</th>
          </tr>
        </thead>
        <tbody>
          {pageItems.map((item, index) => {
            const quantity = item.totalQuantitySold ?? item.totalQuantity ?? 0;
            return (
              <tr key={`${item.sellableItemId ?? item.itemId}-${index}`}>
                <td className="font-semibold">#{(page - 1) * itemsPerPage + index + 1}</td>
                <td className="font-semibold">{item.itemName}</td>
                <td>{item.itemType === 'COMBO' ? 'Combo' : 'Món ăn'}</td>
                <td>{quantity.toLocaleString('vi-VN')}</td>
                <td className="font-semibold" style={{ color: 'var(--color-primary)' }}>{formatCurrency(item.totalRevenue)}</td>
              </tr>
            );
          })}
          <TableFillerRows count={fillerRows} colSpan={5} />
        </tbody>
      </table>
      {hasPagination && <AdminTablePagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
    </div>
  );
}

function EmptyReport({ text }: { text: string }) {
  return (
    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
      {text}
    </div>
  );
}

function formatCurrency(value: number) {
  return `${value.toLocaleString('vi-VN')}đ`;
}

function shortLabel(label: string) {
  if (label.length <= 8) return label;
  return label.slice(5);
}
