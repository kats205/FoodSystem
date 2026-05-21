import axiosClient from './axiosClient';
import type { Cart, AddCartItemRequest } from '../types';

export const cartApi = {
  getCart: () =>
    axiosClient.get<Cart>('/cart').then((r) => r.data),

  addItem: (data: AddCartItemRequest) =>
    axiosClient.post<Cart>('/cart/items', data).then((r) => r.data),

  updateItem: (id: number, quantity: number) =>
    axiosClient.put<Cart>(`/cart/items/${id}`, { quantity }).then((r) => r.data),

  removeItem: (id: number) =>
    axiosClient.delete<Cart>(`/cart/items/${id}`).then((r) => r.data),

  clearCart: () =>
    axiosClient.delete<Cart>('/cart').then((r) => r.data),
};
