import axiosClient from './axiosClient';
import type { PaymentDto } from '../types';

export const paymentApi = {
  getByOrderId: (orderId: number) =>
    axiosClient.get<PaymentDto>(`/payments/order/${orderId}`).then((r) => r.data),
};
