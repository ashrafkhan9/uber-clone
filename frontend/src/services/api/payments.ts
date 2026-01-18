import apiClient from './client';
import { ApiResponse, Payment } from '../../types';

export const paymentsApi = {
  processPayment: async (rideId: string, userId: string, amount: number, paymentMethod = 'card'): Promise<ApiResponse<Payment>> => {
    const response = await apiClient.post('/api/payments', {
      rideId,
      userId,
      amount,
      paymentMethod,
    });
    return response.data;
  },

  getPaymentHistory: async (userId: string, limit = 50, offset = 0): Promise<ApiResponse<Payment[]>> => {
    const response = await apiClient.get('/api/payments', {
      params: { userId, limit, offset },
    });
    return response.data;
  },

  addPaymentMethod: async (userId: string, type: string, lastFour?: string, isDefault = false): Promise<ApiResponse<any>> => {
    const response = await apiClient.post('/api/payments/methods', {
      userId,
      type,
      lastFour,
      isDefault,
    });
    return response.data;
  },

  getPaymentMethods: async (userId: string): Promise<ApiResponse<any[]>> => {
    const response = await apiClient.get(`/api/payments/methods/${userId}`);
    return response.data;
  },

  deletePaymentMethod: async (methodId: string): Promise<ApiResponse<void>> => {
    const response = await apiClient.delete(`/api/payments/methods/${methodId}`);
    return response.data;
  },

  createPaymentIntent: async (data: {
    rideId: string;
    userId: string;
    amount: number;
    currency?: string;
    paymentMethodId?: string;
  }): Promise<ApiResponse<{ clientSecret: string; paymentIntentId: string }>> => {
    const response = await apiClient.post('/api/payments/create-intent', data);
    return response.data;
  },

  confirmPayment: async (data: {
    paymentIntentId: string;
    rideId: string;
    userId: string;
    amount: number;
    paymentMethodId?: string;
  }): Promise<ApiResponse<Payment>> => {
    const response = await apiClient.post('/api/payments/confirm', data);
    return response.data;
  },
};

