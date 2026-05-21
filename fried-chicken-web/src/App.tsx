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

// ── Sprint C: Admin pages ─────────────────────────────────────────────────────
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminOrderDetailPage = lazy(() => import('./pages/admin/AdminOrderDetailPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminProductVariantsPage = lazy(() => import('./pages/admin/AdminProductVariantsPage'));
const AdminCombosPage = lazy(() => import('./pages/admin/AdminCombosPage'));
const AdminVouchersPage = lazy(() => import('./pages/admin/AdminVouchersPage'));
const AdminDeliveryZonesPage = lazy(() => import('./pages/admin/AdminDeliveryZonesPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));

// Sprint B & C: Placeholder no longer needed — all routes are wired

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
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/orders" element={<AdminOrdersPage />} />
                <Route path="/admin/orders/:id" element={<AdminOrderDetailPage />} />
                <Route path="/admin/categories" element={<AdminCategoriesPage />} />
                <Route path="/admin/products" element={<AdminProductsPage />} />
                <Route path="/admin/product-variants" element={<AdminProductVariantsPage />} />
                <Route path="/admin/combos" element={<AdminCombosPage />} />
                <Route path="/admin/vouchers" element={<AdminVouchersPage />} />
                <Route path="/admin/delivery-zones" element={<AdminDeliveryZonesPage />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/reports" element={<AdminReportsPage />} />
              </Route>
            </Route>

            {/* 404 */}
            <Route path="*" element={<Navigate to="/menu" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster richColors position="top-right" closeButton expand duration={4000} />
    </QueryClientProvider>
  );
}
