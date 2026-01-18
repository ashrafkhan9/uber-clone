import apiClient from './client';
import { ApiResponse, Location } from '../../types';

export const locationsApi = {
  updateDriverLocation: async (driverId: string, latitude: number, longitude: number): Promise<ApiResponse<void>> => {
    const response = await apiClient.post('/api/locations/driver', {
      driverId,
      latitude,
      longitude,
    });
    return response.data;
  },

  getDriverLocation: async (driverId: string): Promise<ApiResponse<Location>> => {
    const response = await apiClient.get(`/api/locations/driver/${driverId}`);
    return response.data;
  },

  findNearbyDrivers: async (latitude: number, longitude: number, radius = 5): Promise<ApiResponse<any[]>> => {
    const response = await apiClient.post('/api/locations/nearby-drivers', {
      latitude,
      longitude,
      radius,
    });
    return response.data;
  },
};

