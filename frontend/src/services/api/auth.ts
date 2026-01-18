import apiClient from './client';
import { ApiResponse, AuthResponse, User } from '../../types';

export const authApi = {
  register: async (data: {
    email: string;
    password: string;
    name: string;
    phone: string;
    role?: 'rider' | 'driver';
  }): Promise<ApiResponse<AuthResponse>> => {
    const response = await apiClient.post('/api/users/auth/register', data);
    return response.data;
  },

  login: async (email: string, password: string): Promise<ApiResponse<AuthResponse>> => {
    console.log('Making login API call...', { email });
    try {
      const response = await apiClient.post('/api/users/auth/login', { email, password });
      console.log('Login API response:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('Login API error:', error);
      throw error;
    }
  },

  getProfile: async (): Promise<ApiResponse<User>> => {
    const response = await apiClient.get('/api/users/me');
    return response.data;
  },

  updateProfile: async (data: { name?: string; phone?: string }): Promise<ApiResponse<User>> => {
    const response = await apiClient.put('/api/users/me', data);
    return response.data;
  },

  getSettings: async (): Promise<ApiResponse<{
    darkMode: boolean;
    language: string;
    notificationsEnabled: boolean;
    emailNotifications: boolean;
    pushNotifications: boolean;
  }>> => {
    const response = await apiClient.get('/api/users/me/settings');
    return response.data;
  },

  updateSettings: async (data: {
    darkMode?: boolean;
    language?: string;
    notificationsEnabled?: boolean;
    emailNotifications?: boolean;
    pushNotifications?: boolean;
  }): Promise<ApiResponse<void>> => {
    const response = await apiClient.put('/api/users/me/settings', data);
    return response.data;
  },
};

