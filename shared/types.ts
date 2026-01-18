// Shared types across all microservices

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'rider' | 'driver';
  createdAt: Date;
  updatedAt: Date;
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
  createdAt: Date;
  updatedAt: Date;
}

export interface Ride {
  id: string;
  riderId: string;
  driverId?: string;
  pickupLocation: Location;
  dropoffLocation: Location;
  status: 'pending' | 'accepted' | 'in-progress' | 'completed' | 'cancelled';
  fare?: number;
  distance?: number;
  duration?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface Payment {
  id: string;
  rideId: string;
  userId: string;
  amount: number;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  paymentMethod: string;
  transactionId?: string;
  createdAt: Date;
}

export interface Rating {
  id: string;
  rideId: string;
  raterId: string;
  ratedId: string;
  rating: number; // 1-5
  comment?: string;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'push' | 'sms' | 'email';
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

export interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

