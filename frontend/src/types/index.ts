// Shared types for frontend

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'rider' | 'driver';
  createdAt?: string;
  updatedAt?: string;
}

export interface Driver {
  id: string;
  userId: string;
  licenseNumber: string;
  vehicleType: string;
  vehicleModel: string;
  vehiclePlate: string;
  status: 'online' | 'offline' | 'busy';
  isVerified: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface Ride {
  id: string;
  riderId: string;
  driverId?: string;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupAddress?: string;
  dropoffLatitude: number;
  dropoffLongitude: number;
  dropoffAddress?: string;
  status: 'pending' | 'accepted' | 'in-progress' | 'completed' | 'cancelled';
  fare?: number;
  distance?: number;
  duration?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  rideId: string;
  userId: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentMethod: string;
  transactionId?: string;
  createdAt: string;
}

export interface Rating {
  id: string;
  rideId: string;
  raterId: string;
  ratedId: string;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}



