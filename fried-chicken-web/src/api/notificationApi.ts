import axiosClient from './axiosClient';
import type { AppNotification } from '../types';

export const notificationApi = {
  getNotifications: () =>
    axiosClient.get<AppNotification[]>('/notifications').then((r) => r.data),

  getUnreadCount: () =>
    axiosClient.get<{ count: number }>('/notifications/unread-count').then((r) => r.data.count),

  markAsRead: (id: number) =>
    axiosClient.put(`/notifications/${id}/read`).then((r) => r.data),

  markAllAsRead: () =>
    axiosClient.put('/notifications/read-all').then((r) => r.data),
};
