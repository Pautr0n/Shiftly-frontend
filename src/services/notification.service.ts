import { api } from './api';
import type { NotificationResponseDto } from '../types/api.types';
import type { PaginatedResponse } from '../types/api.types';

export const notificationService = {
  getNotifications: async (params?: {
    page?: number;
    size?: number;
  }): Promise<PaginatedResponse<NotificationResponseDto>> => {
    const response = await api.get<PaginatedResponse<NotificationResponseDto>>(
      '/notifications',
      { params }
    );
    return response.data;
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await api.get<{ unreadCount: number }>(
      '/notifications/unread-count'
    );
    return response.data.unreadCount;
  },

  markAsRead: async (id: number): Promise<void> => {
    await api.patch(`/notifications/${id}/read`);
  },

  markAllAsRead: async (): Promise<void> => {
    await api.patch('/notifications/read-all');
  },
};
