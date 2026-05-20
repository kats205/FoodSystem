import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthGuard, AdminGuard, GuestGuard } from './components/common/Guards';
import { UserLayout } from './layouts/UserLayout';
import { AdminLayout } from './layouts/AdminLayout';

// Lazy placeholder pages — will be replaced with real implementations
const Placeholder = ({ name }: { name: string }) => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="text-center">
      <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-primary)' }}>{name}</h1>
      <p style={{ color: 'var(--color-text-secondary)' }}>Đang phát triển...</p>
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public root → redirect to menu */}
          <Route path="/" element={<Navigate to="/menu" replace />} />

          {/* Guest-only routes (redirect to /menu if already logged in) */}
          <Route element={<GuestGuard />}>
            <Route path="/login" element={<Placeholder name="Đăng nhập" />} />
            <Route path="/register" element={<Placeholder name="Đăng ký" />} />
          </Route>

          {/* Public user routes */}
          <Route element={<UserLayout />}>
            <Route path="/menu" element={<Placeholder name="Thực đơn" />} />
            <Route path="/products/:id" element={<Placeholder name="Chi tiết món" />} />
            <Route path="/combos/:id" element={<Placeholder name="Chi tiết combo" />} />

            {/* Protected user routes */}
            <Route element={<AuthGuard />}>
              <Route path="/cart" element={<Placeholder name="Giỏ hàng" />} />
              <Route path="/checkout" element={<Placeholder name="Thanh toán" />} />
              <Route path="/payment/:orderId" element={<Placeholder name="QR VietQR" />} />
              <Route path="/orders" element={<Placeholder name="Đơn hàng của tôi" />} />
              <Route path="/orders/:id" element={<Placeholder name="Chi tiết đơn hàng" />} />
              <Route path="/profile" element={<Placeholder name="Hồ sơ" />} />
            </Route>
          </Route>

          {/* Admin routes */}
          <Route path="/admin/login" element={<Placeholder name="Admin Login" />} />
          <Route element={<AdminGuard />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={<Placeholder name="Dashboard" />} />
              <Route path="/admin/orders" element={<Placeholder name="Quản lý đơn hàng" />} />
              <Route path="/admin/orders/:id" element={<Placeholder name="Chi tiết đơn hàng (Admin)" />} />
              <Route path="/admin/categories" element={<Placeholder name="Quản lý danh mục" />} />
              <Route path="/admin/products" element={<Placeholder name="Quản lý món ăn" />} />
              <Route path="/admin/product-variants" element={<Placeholder name="Quản lý biến thể" />} />
              <Route path="/admin/combos" element={<Placeholder name="Quản lý combo" />} />
              <Route path="/admin/vouchers" element={<Placeholder name="Quản lý voucher" />} />
              <Route path="/admin/delivery-zones" element={<Placeholder name="Khu vực giao hàng" />} />
              <Route path="/admin/users" element={<Placeholder name="Quản lý người dùng" />} />
              <Route path="/admin/reports" element={<Placeholder name="Báo cáo" />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route path="*" element={<Navigate to="/menu" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
