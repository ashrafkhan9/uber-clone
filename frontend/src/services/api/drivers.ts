import apiClient from './client';
import { ApiResponse, Driver } from '../../types';

export const driversApi = {
  registerDriver: async (data: {
    licenseNumber: string;
    vehicleType: string;
    vehicleModel: string;
    vehiclePlate: string;
  }): Promise<ApiResponse<Driver>> => {
    const response = await apiClient.post('/api/drivers', data);
    return response.data;
  },

  getDriverProfile: async (): Promise<ApiResponse<Driver>> => {
    const response = await apiClient.get('/api/drivers/me');
    return response.data;
  },

  updateStatus: async (status: 'online' | 'offline' | 'busy'): Promise<ApiResponse<void>> => {
    const response = await apiClient.patch('/api/drivers/me/status', { status });
    return response.data;
  },

  getAvailableDrivers: async (): Promise<ApiResponse<Driver[]>> => {
    const response = await apiClient.get('/api/drivers/available');
    return response.data;
  },
};

