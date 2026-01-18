import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ridesApi } from '../services/api/rides';
import { Ride } from '../types';
import { useSocket } from '../context/SocketContext';

export const useRide = (rideId?: string) => {
  const queryClient = useQueryClient();
  const { socket, isConnected } = useSocket();

  // Get ride details
  const { data: ride, isLoading, error } = useQuery({
    queryKey: ['ride', rideId],
    queryFn: () => ridesApi.getRide(rideId!),
    enabled: !!rideId,
    refetchInterval: (data) => {
      // Stop polling if ride is completed or cancelled
      if (data?.data?.status === 'completed' || data?.data?.status === 'cancelled') {
        return false;
      }
      // Poll every 5 seconds for active rides
      return 5000;
    },
  });

  // Listen for real-time updates
  useEffect(() => {
    if (!socket || !isConnected || !rideId) return;

    const handleLocationUpdate = (data: { driverId: string; latitude: number; longitude: number }) => {
      if (ride?.data?.driverId === data.driverId) {
        queryClient.setQueryData(['ride', rideId], (old: any) => {
          if (old?.data) {
            return {
              ...old,
              data: {
                ...old.data,
                driverLocation: {
                  latitude: data.latitude,
                  longitude: data.longitude,
                },
              },
            };
          }
          return old;
        });
      }
    };

    const handleRideStatusUpdate = (data: { rideId: string; status: string }) => {
      if (data.rideId === rideId) {
        queryClient.invalidateQueries({ queryKey: ['ride', rideId] });
      }
    };

    socket.on('location-update', handleLocationUpdate);
    socket.on('ride-status-update', handleRideStatusUpdate);

    // Join ride room for updates
    socket.emit('join-ride', rideId);

    return () => {
      socket.off('location-update', handleLocationUpdate);
      socket.off('ride-status-update', handleRideStatusUpdate);
      socket.emit('leave-ride', rideId);
    };
  }, [socket, isConnected, rideId, ride?.data?.driverId, queryClient]);

  return {
    ride: ride?.data,
    isLoading,
    error,
  };
};

export const useRideHistory = () => {
  return useQuery({
    queryKey: ['rides', 'history'],
    queryFn: () => ridesApi.getRideHistory(),
  });
};

export const useCreateRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ pickupLocation, dropoffLocation }: { pickupLocation: any; dropoffLocation: any }) =>
      ridesApi.createRide(pickupLocation, dropoffLocation),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rides', 'history'] });
    },
  });
};

export const useAcceptRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (rideId: string) => ridesApi.acceptRide(rideId),
    onSuccess: (_, rideId) => {
      queryClient.invalidateQueries({ queryKey: ['ride', rideId] });
      queryClient.invalidateQueries({ queryKey: ['rides', 'history'] });
    },
  });
};

export const useCompleteRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ rideId, duration }: { rideId: string; duration?: number }) =>
      ridesApi.completeRide(rideId, duration),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ride', variables.rideId] });
      queryClient.invalidateQueries({ queryKey: ['rides', 'history'] });
    },
  });
};

export const useCancelRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (rideId: string) => ridesApi.cancelRide(rideId),
    onSuccess: (_, rideId) => {
      queryClient.invalidateQueries({ queryKey: ['ride', rideId] });
      queryClient.invalidateQueries({ queryKey: ['rides', 'history'] });
    },
  });
};

export const useStartRide = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (rideId: string) => ridesApi.startRide(rideId),
    onSuccess: (_, rideId) => {
      queryClient.invalidateQueries({ queryKey: ['ride', rideId] });
      queryClient.invalidateQueries({ queryKey: ['rides', 'history'] });
      queryClient.invalidateQueries({ queryKey: ['rides', 'pending'] });
    },
  });
};

