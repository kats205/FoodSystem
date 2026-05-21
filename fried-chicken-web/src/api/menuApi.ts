import axiosClient from './axiosClient';
import type { Category, Product, Combo } from '../types';

export const menuApi = {
  getCategories: () =>
    axiosClient.get<Category[]>('/menu/categories').then((r) => r.data),

  getProductsByCategory: (categoryId: number) =>
    axiosClient.get<Product[]>(`/menu/categories/${categoryId}/products`).then((r) => r.data),

  getProduct: (id: number) =>
    axiosClient.get<Product>(`/menu/products/${id}`).then((r) => r.data),

  getCombos: () =>
    axiosClient.get<Combo[]>('/menu/combos').then((r) => r.data),

  getCombo: (id: number) =>
    axiosClient.get<Combo>(`/menu/combos/${id}`).then((r) => r.data),
};
