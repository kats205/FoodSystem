import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthGuard, AdminGuard, GuestGuard } from './components/common/Guards';
import { UserLayout } from './layouts/UserLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { LoadingSpinner } from './components/common/LoadingSpinner';

// ── Sprint A: Auth + Menu ────────────────────────────────────────────────────
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const MenuPage = lazy(() => import('./pages/user/MenuPage'));
const ProductDetailPage = lazy(() => import('./pages/user/ProductDetailPage'));
const ComboDetailPage = lazy(() => import('./pages/user/ComboDetailPage'));

// ── Sprint B: Cart + Checkout + Payment + Orders + Profile ───────────────────
const CartPage = lazy(() => import('./pages/user/CartPage'));
const CheckoutPage = lazy(() => import('./pages/user/CheckoutPage'));
const PaymentPage = lazy(() => import('./pages/user/PaymentPage'));
const OrdersPage = lazy(() => import('./pages/user/OrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/user/OrderDetailPage'));
const ProfilePage = lazy(() => import('./pages/user/ProfilePage'));

// ── Sprint B & C: Placeholders (will be replaced) ────────────────────────────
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
        <Suspense fallback={<LoadingSpinner text="Đang tải trang..." />}>
          <Routes>
            {/* Public root → redirect to menu */}
            <Route path="/" element={<Navigate to="/menu" replace />} />

            {/* Guest-only routes (redirect to /menu if already logged in) */}
            <Route element={<GuestGuard />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Public user routes */}
            <Route element={<UserLayout />}>
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
              <Route path="/combos/:id" element={<ComboDetailPage />} />

              {/* Protected user routes */}
              <Route element={<AuthGuard />}>
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/payment/:orderId" element={<PaymentPage />} />
                <Route path="/orders" element={<OrdersPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Route>
            </Route>

            {/* Admin routes — shared login page, redirect /admin/login → /login */}
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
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
        </Suspense>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  );
}
