import axiosClient from './axiosClient';
import type {
  Order, AdminUser, Category, Product, ProductVariant,
  Combo, DeliveryZone, RevenueReport, TopSellingItem,
} from '../types';

// ── Admin Orders ──────────────────────────────────────────────────────────────
export const adminOrdersApi = {
  getAll: (params?: { status?: string; orderType?: string; fromDate?: string; toDate?: string }) =>
    axiosClient.get<Order[]>('/admin/orders', { params }).then((r) => r.data),

  getById: (id: number) =>
    axiosClient.get<Order>(`/admin/orders/${id}`).then((r) => r.data),

  updateStatus: (id: number, status: string) =>
    axiosClient.put(`/admin/orders/${id}/status`, { status }).then((r) => r.data),

  cancel: (id: number, reason: string) =>
    axiosClient.post(`/admin/orders/${id}/cancel`, { reason }).then((r) => r.data),

  confirmPayment: (paymentId: number, transactionCode?: string) =>
    axiosClient.post(`/payments/${paymentId}/admin-confirm`, { transactionCode }).then((r) => r.data),
};

// ── Admin Users ───────────────────────────────────────────────────────────────
export const adminUsersApi = {
  getAll: () =>
    axiosClient.get<AdminUser[]>('/admin/users').then((r) => r.data),

  create: (data: { fullName: string; email: string; password: string; phone?: string; defaultAddress?: string; role: 'USER' | 'ADMIN' }) =>
    axiosClient.post<AdminUser>('/admin/users', data).then((r) => r.data),

  lock: (id: number) =>
    axiosClient.put(`/admin/users/${id}/lock`).then((r) => r.data),

  unlock: (id: number) =>
    axiosClient.put(`/admin/users/${id}/unlock`).then((r) => r.data),
  delete: (id: number) =>
    axiosClient.delete(`/admin/users/${id}`).then((r) => r.data),
};

// ── Admin Menu CRUD ──────────────────────────────────────────────────────────
export const adminMenuApi = {
  // Categories
  getCategories: () => axiosClient.get<Category[]>('/admin/categories').then((r) => r.data),
  createCategory: (data: { name: string; description?: string; isActive?: boolean }) =>
    axiosClient.post('/admin/categories', data).then((r) => r.data),
  updateCategory: (id: number, data: { name: string; description?: string; isActive?: boolean }) =>
    axiosClient.put(`/admin/categories/${id}`, data).then((r) => r.data),
  deleteCategory: (id: number) =>
    axiosClient.delete(`/admin/categories/${id}`).then((r) => r.data),

  // Products — JSON body, not FormData
  getProducts: () => axiosClient.get<Product[]>('/admin/products').then((r) => r.data),
  createProduct: (data: { categoryId: number; name: string; description?: string; imageUrl?: string; isAvailable?: boolean }) =>
    axiosClient.post('/admin/products', data).then((r) => r.data),
  updateProduct: (id: number, data: { categoryId: number; name: string; description?: string; imageUrl?: string; isAvailable?: boolean }) =>
    axiosClient.put(`/admin/products/${id}`, data).then((r) => r.data),
  deleteProduct: (id: number) =>
    axiosClient.delete(`/admin/products/${id}`).then((r) => r.data),

  // Product Variants
  getVariants: (productId?: number) =>
    axiosClient.get<ProductVariant[]>('/admin/product-variants', { params: productId ? { productId } : {} }).then((r) => r.data),
  createVariant: (data: { productId: number; size: string; sauce: string; price: number }) =>
    axiosClient.post('/admin/product-variants', data).then((r) => r.data),
  updateVariant: (id: number, data: { size: string; sauce: string; price: number }) =>
    axiosClient.put(`/admin/product-variants/${id}`, data).then((r) => r.data),
  deleteVariant: (id: number) =>
    axiosClient.delete(`/admin/product-variants/${id}`).then((r) => r.data),

  // Combos — JSON body
  getCombos: () => axiosClient.get<Combo[]>('/admin/combos').then((r) => r.data),
  createCombo: (data: { name: string; description?: string; price: number; imageUrl?: string; items: { productId?: number; productVariantId?: number; quantity: number }[] }) =>
    axiosClient.post('/admin/combos', data).then((r) => r.data),
  updateCombo: (id: number, data: { name: string; description?: string; price: number; imageUrl?: string; items: { productId?: number; productVariantId?: number; quantity: number }[] }) =>
    axiosClient.put(`/admin/combos/${id}`, data).then((r) => r.data),
  setComboAvailability: (id: number, isAvailable: boolean) =>
    axiosClient.put(`/admin/combos/${id}/availability`, { isAvailable }).then((r) => r.data),
  deleteCombo: (id: number) =>
    axiosClient.delete(`/admin/combos/${id}`).then((r) => r.data),

  // Delivery Zones
  getDeliveryZones: () => axiosClient.get<DeliveryZone[]>('/admin/delivery-zones').then((r) => r.data),
  createDeliveryZone: (data: { name: string; shippingFee: number; isActive?: boolean }) =>
    axiosClient.post('/admin/delivery-zones', data).then((r) => r.data),
  updateDeliveryZone: (id: number, data: { name: string; shippingFee: number; isActive?: boolean }) =>
    axiosClient.put(`/admin/delivery-zones/${id}`, data).then((r) => r.data),
  deleteDeliveryZone: (id: number) =>
    axiosClient.delete(`/admin/delivery-zones/${id}`).then((r) => r.data),

  // Vouchers
  getVouchers: () => axiosClient.get<unknown[]>('/admin/vouchers').then((r) => r.data),
  createVoucher: (data: { code: string; discountPercent: number; minOrderAmount: number; startsAt: string; endsAt: string; usageLimit?: number; usageLimitPerUser?: number; status?: string }) =>
    axiosClient.post('/admin/vouchers', data).then((r) => r.data),
  updateVoucher: (id: number, data: { code: string; discountPercent: number; minOrderAmount: number; startsAt: string; endsAt: string; usageLimit?: number; usageLimitPerUser?: number; status?: string }) =>
    axiosClient.put(`/admin/vouchers/${id}`, data).then((r) => r.data),
  deleteVoucher: (id: number) =>
    axiosClient.delete(`/admin/vouchers/${id}`).then((r) => r.data),
};

// ── Admin Reports ─────────────────────────────────────────────────────────────
export const adminReportsApi = {
  getRevenue: (params?: { startDate?: string; endDate?: string; groupBy?: string }) =>
    axiosClient.get<RevenueReport[]>('/admin/reports/revenue', { params }).then((r) => r.data),

  getTopItems: (params?: { itemType?: string; limit?: number }) =>
    axiosClient.get<TopSellingItem[]>('/admin/reports/top-items', { params }).then((r) => r.data),
};
