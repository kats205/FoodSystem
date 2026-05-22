// ── Enums ─────────────────────────────────────────────────────────────────────
export type Role = 'USER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'LOCKED';
export type OrderType = 'DELIVERY' | 'PICKUP';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'DELIVERING'
  | 'COMPLETED'
  | 'CANCELLED';
export type PaymentMethod = 'VIETQR';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUND_PENDING' | 'REFUNDED';
export type ItemType = 'PRODUCT_VARIANT' | 'COMBO';

// ── Auth ──────────────────────────────────────────────────────────────────────
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  defaultAddress?: string;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string;
  defaultAddress?: string;
}

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  defaultAddress?: string;
  role: Role;
  status: UserStatus;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

// ── Menu ──────────────────────────────────────────────────────────────────────
export interface Category {
  id: number;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  description?: string;
  imageUrl?: string;
  isAvailable: boolean;
  avgRating?: number;
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: number;
  sellableItemId: number;
  productId?: number;
  size?: string;
  sauce?: string;
  price: number;
  isAvailable: boolean;
}

export interface ComboItem {
  productId: number;
  productVariantId?: number;
  productName: string;
  size?: string;
  sauce?: string;
  quantity: number;
}

export interface Combo {
  id: number;
  sellableItemId: number;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable: boolean;
  avgRating?: number;
  items?: ComboItem[];
}

// ── Cart ──────────────────────────────────────────────────────────────────────
export interface CartItem {
  id: number;
  sellableItemId: number;
  itemName: string;
  itemType: ItemType;
  size?: string;
  sauce?: string;
  imageUrl?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Cart {
  id: number;
  userId: number;
  items: CartItem[];
  subtotal: number;
}

export interface AddCartItemRequest {
  sellableItemId: number;
  quantity: number;
}

// ── Voucher ───────────────────────────────────────────────────────────────────
export interface DeliveryZone {
  id: number;
  name: string;
  shippingFee: number;
  isActive: boolean;
}

export interface VoucherValidateResponse {
  voucherId: number;
  code?: string;
  discountPercent: number;
  maxDiscountAmount?: number;
  shippingDiscountPercent: number;
  discountAmount: number;
  shippingFeeBeforeDiscount: number;
  shippingFeeAfterDiscount: number;
  subtotal: number;
  finalAmount: number;
}

export interface VoucherDisplay {
  id: number;
  code: string;
  discountPercent: number;
  maxDiscountAmount?: number;
  shippingDiscountPercent: number;
  minOrderAmount: number;
  usageLimit?: number;
  usageLimitPerUser?: number;
  remainingUsage?: number | null;
  conditionText: string;
  canCopy: boolean;
  disabledReason?: string;
  endsAt: string;
}

export type NotificationType =
  | 'PAYMENT_PENDING'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_EXPIRED'
  | 'REFUND_PENDING'
  | 'REFUND_SUCCESS'
  | 'REFUND_FAILED'
  | 'ORDER_STATUS';

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  referenceType?: string;
  referenceId?: number;
  isRead: boolean;
  createdAt: string;
}

// ── Order ─────────────────────────────────────────────────────────────────────
export interface CreateOrderRequest {
  orderType: OrderType;
  deliveryZoneId?: number;
  deliveryAddress?: string;
  voucherCode?: string;
  voucherId?: number;
}

export interface OrderItemDto {
  id: number;
  sellableItemId?: number;
  itemNameSnapshot: string;
  itemTypeSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
  rating?: number;
}

export interface Order {
  id: number;
  userId: number;
  status: OrderStatus;
  orderType: OrderType;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  deliveryAddress?: string;
  deliveryZoneNameSnapshot?: string;
  createdAt: string;
  paymentId?: number;
  paymentStatus?: string;
  items?: OrderItemDto[];
}


// ── Payment ───────────────────────────────────────────────────────────────────
export interface VietQRConfig {
  bankCode: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  addInfo: string;
  template: string;
}

export interface PaymentDto {
  id: number;
  orderId: number;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  transactionCode?: string;
  paidAt?: string;
  createdAt: string;
  expiresAt?: string;
  vietQR?: VietQRConfig;
}

// ── Rating ────────────────────────────────────────────────────────────────────
export interface CreateRatingRequest {
  orderId: number;
  star: number;
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
}

export interface RevenueReport {
  period: string;
  totalRevenue: number;
  totalOrders: number;
}

export interface TopSellingItem {
  itemId: number;
  sellableItemId?: number;
  itemName: string;
  itemType: ItemType;
  totalQuantity: number;
  totalQuantitySold?: number;
  totalRevenue: number;
}
