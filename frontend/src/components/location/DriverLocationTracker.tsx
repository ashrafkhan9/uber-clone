import { useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { locationsApi } from '../../services/api/locations';
import { driversApi } from '../../services/api/drivers';
import { useQuery } from '@tanstack/react-query';

interface DriverLocationTrackerProps {
  enabled?: boolean;
  rideId?: string;
}

export const DriverLocationTracker: React.FC<DriverLocationTrackerProps> = ({
  enabled = true,
  rideId,
}) => {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Get driver profile to get driver ID
  const { data: driverProfile } = useQuery({
    queryKey: ['driver', 'profile'],
    queryFn: () => driversApi.getDriverProfile(),
    enabled: enabled && user?.role === 'driver' && !!user?.id,
    refetchInterval: false,
  });

  useEffect(() => {
    if (!enabled || !user || user.role !== 'driver' || !driverProfile?.data) {
      return;
    }

    const driverId = driverProfile.data.id;

    // Function to update location
    const updateLocation = (latitude: number, longitude: number) => {
      // Update via API
      locationsApi.updateDriverLocation(driverId, latitude, longitude).catch((err) => {
        console.error('Failed to update driver location via API:', err);
      });

      // Also emit via WebSocket for real-time updates
      if (socket && isConnected) {
        socket.emit('location-update', {
          driverId,
          latitude,
          longitude,
        });
      }
    };

    // Get current location and start tracking
    if (navigator.geolocation) {
      // Get initial location
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          updateLocation(latitude, longitude);
        },
        (error) => {
          console.error('Error getting location:', error);
          // Don't show error if it's just a timeout - this is common
          if (error.code !== 3) { // 3 = TIMEOUT
            console.warn('Geolocation error (non-timeout):', error.message);
          }
        },
        {
          enableHighAccuracy: false, // Changed to false to avoid timeouts
          timeout: 10000, // Increased timeout
          maximumAge: 30000, // Accept cached position up to 30 seconds old
        }
      );

      // Watch position for continuous updates
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          updateLocation(latitude, longitude);
        },
        (error) => {
          // Don't spam console with timeout errors
          if (error.code !== 3) { // 3 = TIMEOUT
            console.error('Error watching location:', error);
          }
        },
        {
          enableHighAccuracy: false, // Changed to false to avoid timeouts
          timeout: 15000, // Increased timeout
          maximumAge: 10000, // Accept cached position up to 10 seconds old
        }
      );

      // Also send updates via API every 10 seconds as backup
      intervalRef.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            updateLocation(latitude, longitude);
          },
          (error) => {
            // Don't spam console with timeout errors
            if (error.code !== 3) { // 3 = TIMEOUT
              console.error('Error in interval location update:', error);
            }
          },
          {
            enableHighAccuracy: false, // Changed to false to avoid timeouts
            timeout: 10000, // Increased timeout
            maximumAge: 15000, // Accept cached position up to 15 seconds old
          }
        );
      }, 10000); // Update every 10 seconds (reduced frequency)
    } else {
      console.warn('Geolocation is not supported by this browser.');
    }

    // Cleanup
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, user, driverProfile, socket, isConnected, rideId]);

  // This component doesn't render anything
  return null;
};

