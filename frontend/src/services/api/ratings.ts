import apiClient from './client';
import { ApiResponse, Rating } from '../../types';

export const ratingsApi = {
  createRating: async (
    rideId: string,
    raterId: string,
    ratedId: string,
    rating: number,
    comment?: string
  ): Promise<ApiResponse<Rating>> => {
    const response = await apiClient.post('/api/ratings', {
      rideId,
      raterId,
      ratedId,
      rating,
      comment,
    });
    return response.data;
  },

  getUserRatings: async (userId: string, limit = 50, offset = 0): Promise<ApiResponse<Rating[]>> => {
    const response = await apiClient.get(`/api/ratings/user/${userId}`, {
      params: { limit, offset },
    });
    return response.data;
  },

  getAverageRating: async (userId: string): Promise<ApiResponse<{ averageRating: number; totalRatings: number }>> => {
    const response = await apiClient.get(`/api/ratings/user/${userId}/average`);
    return response.data;
  },

  getRideRatings: async (rideId: string): Promise<ApiResponse<Rating[]>> => {
    const response = await apiClient.get(`/api/ratings/ride/${rideId}`);
    return response.data;
  },
};

