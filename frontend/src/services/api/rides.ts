import apiClient from './client';
import { ApiResponse, Ride, Location } from '../../types';

export const ridesApi = {
  createRide: async (pickupLocation: Location, dropoffLocation: Location): Promise<ApiResponse<Ride>> => {
    const response = await apiClient.post('/api/rides', {
      pickupLocation,
      dropoffLocation,
    });
    return response.data;
  },

  getRide: async (id: string): Promise<ApiResponse<Ride>> => {
    const response = await apiClient.get(`/api/rides/${id}`);
    return response.data;
  },

  getRideHistory: async (limit = 50, offset = 0): Promise<ApiResponse<Ride[]>> => {
    const response = await apiClient.get('/api/rides', {
      params: { limit, offset },
    });
    return response.data;
  },

  acceptRide: async (id: string): Promise<ApiResponse<Ride>> => {
    const response = await apiClient.post(`/api/rides/${id}/accept`);
    return response.data;
  },

  startRide: async (id: string): Promise<ApiResponse<Ride>> => {
    const response = await apiClient.post(`/api/rides/${id}/start`);
    return response.data;
  },

  completeRide: async (id: string, duration?: number): Promise<ApiResponse<Ride>> => {
    const response = await apiClient.post(`/api/rides/${id}/complete`, { duration });
    return response.data;
  },

  cancelRide: async (id: string): Promise<ApiResponse<Ride>> => {
    const response = await apiClient.post(`/api/rides/${id}/cancel`);
    return response.data;
  },

  getPendingRides: async (): Promise<ApiResponse<Ride[]>> => {
    const response = await apiClient.get('/api/rides', {
      params: { status: 'pending', role: 'driver' },
    });
    return response.data;
  },
};

