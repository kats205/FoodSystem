import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { cartApi } from '../api/cartApi';
import type { AddCartItemRequest } from '../types';

export function useCart() {
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: cartApi.getCart,
    retry: false,
  });

  const addItemMutation = useMutation({
    mutationFn: (data: AddCartItemRequest) => cartApi.addItem(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Đã thêm vào giỏ hàng!');
    },
    onError: (error: unknown) => {
      let msg: unknown = 'Không thể thêm vào giỏ hàng';
      if (isAxiosError(error) && error.response?.data) {
        msg = error.response.data;
      }
      toast.error(typeof msg === 'string' ? msg : 'Không thể thêm vào giỏ hàng');
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({ id, quantity }: { id: number; quantity: number }) => cartApi.updateItem(id, quantity),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['cart'] }),
    onError: () => toast.error('Không thể cập nhật'),
  });

  const removeItemMutation = useMutation({
    mutationFn: (id: number) => cartApi.removeItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Đã xóa khỏi giỏ hàng');
    },
    onError: () => toast.error('Không thể xóa'),
  });

  const clearCartMutation = useMutation({
    mutationFn: cartApi.clearCart,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Đã xóa giỏ hàng');
    },
  });

  return {
    cart,
    isLoading,
    cartCount: cart?.items?.length ?? 0,
    addItem: addItemMutation.mutate,
    addItemAsync: addItemMutation.mutateAsync,
    addingItem: addItemMutation.isPending,
    updateItem: updateItemMutation.mutate,
    removeItem: removeItemMutation.mutate,
    clearCart: clearCartMutation.mutate,
  };
}
