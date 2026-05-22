import axiosClient from './axiosClient';
import type { CreateOrderRequest, Order, VoucherValidateResponse, DeliveryZone } from '../types';

export const orderApi = {
  // Checkout controller — creates order
  checkout: (data: CreateOrderRequest) =>
    axiosClient.post<Order>('/checkout', data).then((r) => r.data),

  validateVoucher: (code: string, orderType: string, deliveryZoneId?: number) =>
    axiosClient.post<VoucherValidateResponse>('/checkout/validate-voucher', { code, orderType, deliveryZoneId }).then((r) => r.data),

  getDeliveryZones: () =>
    axiosClient.get<DeliveryZone[]>('/delivery-zones').then((r) => r.data),

  // Orders controller — user's orders
  getMyOrders: () =>
    axiosClient.get<Order[]>('/orders').then((r) => r.data),

  getOrder: (id: number) =>
    axiosClient.get<Order>(`/orders/${id}`).then((r) => r.data),

  cancelOrder: (id: number, reason: string) =>
    axiosClient.post(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
};
