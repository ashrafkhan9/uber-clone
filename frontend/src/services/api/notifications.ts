import apiClient from './client';
import { ApiResponse } from '../../types';

export interface Notification {
  id: string;
  userId: string;
  type: 'push' | 'sms' | 'email';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const notificationsApi = {
  getUserNotifications: async (userId: string, limit = 50, offset = 0, unreadOnly = false): Promise<ApiResponse<Notification[]>> => {
    const response = await apiClient.get(`/api/notifications/${userId}`, {
      params: { limit, offset, unreadOnly },
    });
    return response.data;
  },

  markAsRead: async (notificationId: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.patch(`/api/notifications/${notificationId}/read`);
    return response.data;
  },

  markAllAsRead: async (userId: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.patch(`/api/notifications/${userId}/read-all`);
    return response.data;
  },

  getUnreadCount: async (userId: string): Promise<ApiResponse<{ count: number }>> => {
    const response = await apiClient.get(`/api/notifications/${userId}/unread-count`);
    return response.data;
  },
};

