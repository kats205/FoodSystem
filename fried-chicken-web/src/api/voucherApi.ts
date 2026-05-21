import axiosClient from './axiosClient';
import type { VoucherDisplay } from '../types';

export const voucherApi = {
  getActiveVouchers: () =>
    axiosClient.get<VoucherDisplay[]>('/vouchers/active').then((r) => r.data),
};
