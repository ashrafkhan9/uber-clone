import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Card,
  CardContent,
  Grid,
  LinearProgress,
} from '@mui/material';
import {
  LocationOn,
  Navigation,
  CheckCircle,
  AccessTime,
  AttachMoney,
  Route,
  PlayArrow,
  Stop,
  Person,
} from '@mui/icons-material';
import { MapView } from '../../components/map/MapView';
import { useRide } from '../../hooks/useRide';
import { useStartRide, useCompleteRide } from '../../hooks/useRide';
import { Loading } from '../../components/common/Loading';
import { useAuth } from '../../context/AuthContext';
import { DriverLocationTracker } from '../../components/location/DriverLocationTracker';
import { RatingModal } from '../../components/rating/RatingModal';

export const DriverActiveRide: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { ride, isLoading } = useRide(id);
  const startRideMutation = useStartRide();
  const completeRideMutation = useCompleteRide();
  const [rideStartTime, setRideStartTime] = useState<Date | null>(null);
  const [rideDuration, setRideDuration] = useState(0);
  const [driverLocation, setDriverLocation] = useState<[number, number] | null>(null);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [hasRated, setHasRated] = useState(false);

  useEffect(() => {
    if (ride?.status === 'in-progress' && !rideStartTime) {
      setRideStartTime(new Date());
    }

    // Calculate duration if ride is in progress
    if (ride?.status === 'in-progress' && rideStartTime) {
      const interval = setInterval(() => {
        const duration = Math.floor((new Date().getTime() - rideStartTime.getTime()) / 1000);
        setRideDuration(duration);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [ride?.status, rideStartTime]);

  // Get driver location from ride data (updated via WebSocket in useRide hook)
  useEffect(() => {
    if (ride?.driverId) {
      const location = (ride as any).driverLocation;
      if (location?.latitude && location?.longitude) {
        setDriverLocation([location.latitude, location.longitude]);
      } else {
        setDriverLocation(null);
      }
    } else {
      setDriverLocation(null);
    }
  }, [ride]);

  const handleStartRide = async () => {
    if (!id) return;
    try {
      await startRideMutation.mutateAsync(id);
      setRideStartTime(new Date());
    } catch (error) {
      console.error('Start ride error:', error);
    }
  };

  const handleCompleteRide = async () => {
    if (!id) return;
    try {
      const duration = rideDuration || undefined;
      await completeRideMutation.mutateAsync({ rideId: id, duration });
      // Show rating modal after completion (only once)
      if (ride?.riderId && !hasRated) {
        setTimeout(() => {
          setShowRatingModal(true);
        }, 2000);
      } else {
        // Navigate back to dashboard after completion
        setTimeout(() => {
          navigate('/driver/dashboard');
        }, 2000);
      }
    } catch (error) {
      console.error('Complete ride error:', error);
    }
  };

  // Auto-show rating modal when ride is completed (only once)
  useEffect(() => {
    if (ride?.status === 'completed' && ride?.riderId && !hasRated && user?.role === 'driver') {
      const timer = setTimeout(() => {
        setShowRatingModal(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [ride, hasRated, user?.role]);

  if (isLoading) {
    return <Loading />;
  }

  if (!ride) {
    return (
      <Box>
        <Alert severity="error">Ride not found</Alert>
        <Button onClick={() => navigate('/driver/dashboard')} sx={{ mt: 2 }}>
          Go to Dashboard
        </Button>
      </Box>
    );
  }

  // Verify this ride belongs to the current driver
  if (ride.driverId && user?.role === 'driver') {
    // Could add additional check here if needed
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'accepted':
        return 'info';
      case 'in-progress':
        return 'primary';
      case 'completed':
        return 'success';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
    }
  };

  // Handle both camelCase and snake_case property names from API
  const pickupLat = (ride as any).pickupLatitude || (ride as any).pickup_latitude;
  const pickupLng = (ride as any).pickupLongitude || (ride as any).pickup_longitude;
  const dropoffLat = (ride as any).dropoffLatitude || (ride as any).dropoff_latitude;
  const dropoffLng = (ride as any).dropoffLongitude || (ride as any).dropoff_longitude;
  
  const center: { lat: number; lng: number } = pickupLat && pickupLng
    ? { lat: Number(pickupLat), lng: Number(pickupLng) }
    : { lat: 31.4526, lng: 74.4430 };

  const markers = [];

  if (pickupLat && pickupLng) {
    const pickupPos: [number, number] = [Number(pickupLat), Number(pickupLng)];
    if (!isNaN(pickupPos[0]) && !isNaN(pickupPos[1])) {
      markers.push({
        position: pickupPos,
        title: 'Pickup Location',
        type: 'pickup' as const,
      });
    }
  }

  if (dropoffLat && dropoffLng) {
    const dropoffPos: [number, number] = [Number(dropoffLat), Number(dropoffLng)];
    if (!isNaN(dropoffPos[0]) && !isNaN(dropoffPos[1])) {
      markers.push({
        position: dropoffPos,
        title: 'Dropoff Location',
        type: 'dropoff' as const,
      });
    }
  }

  // Route for visualization - use driver location if available and ride is in progress
  const route = (() => {
    // Handle both camelCase and snake_case property names
    const pickupLat = (ride as any).pickupLatitude || (ride as any).pickup_latitude;
    const pickupLng = (ride as any).pickupLongitude || (ride as any).pickup_longitude;
    const dropoffLat = (ride as any).dropoffLatitude || (ride as any).dropoff_latitude;
    const dropoffLng = (ride as any).dropoffLongitude || (ride as any).dropoff_longitude;
    
    if (!pickupLat || !pickupLng || !dropoffLat || !dropoffLng) {
      return undefined;
    }
    
    // If ride is in progress and driver location is available, show route from driver to dropoff
    if (ride.status === 'in-progress' && driverLocation) {
      return {
        from: driverLocation as [number, number],
        to: [Number(dropoffLat), Number(dropoffLng)] as [number, number],
        showInfo: true,
      };
    }
    
    // If accepted, show route from pickup to dropoff
    if (ride.status === 'accepted') {
      return {
        from: [Number(pickupLat), Number(pickupLng)] as [number, number],
        to: [Number(dropoffLat), Number(dropoffLng)] as [number, number],
        showInfo: true,
      };
    }
    
    // Otherwise show route from pickup to dropoff
    return {
      from: [Number(pickupLat), Number(pickupLng)] as [number, number],
      to: [Number(dropoffLat), Number(dropoffLng)] as [number, number],
      showInfo: true,
    };
  })();

  const getStatusProgress = (status: string) => {
    switch (status) {
      case 'accepted':
        return 50;
      case 'in-progress':
        return 75;
      case 'completed':
        return 100;
      default:
        return 25;
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      {/* Track driver location automatically when ride is active */}
      {(ride.status === 'accepted' || ride.status === 'in-progress') && (
        <DriverLocationTracker enabled={true} rideId={id} />
      )}
      
      <Box sx={{ pt: 4, pb: 2 }}>
        <Typography
          variant="h3"
          gutterBottom
          sx={{
            fontWeight: 700,
            background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            mb: 1,
          }}
        >
          Active Ride
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
          Manage your current ride
        </Typography>
      </Box>

      <Paper
        elevation={0}
        sx={{
          p: 4,
          mt: 2,
          background: 'white',
          borderRadius: 4,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
        }}
      >
        {/* Status Header */}
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Navigation sx={{ fontSize: 32, color: 'primary.main' }} />
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                Ride Status
              </Typography>
            </Box>
            <Chip
              label={ride.status.toUpperCase().replace('-', ' ')}
              color={getStatusColor(ride.status) as any}
              sx={{
                fontWeight: 600,
                fontSize: '0.875rem',
                px: 1,
              }}
              icon={
                ride.status === 'completed' ? (
                  <CheckCircle />
                ) : ride.status === 'in-progress' ? (
                  <AccessTime />
                ) : (
                  <CircularProgress size={16} />
                )
              }
            />
          </Box>
          <LinearProgress
            variant="determinate"
            value={getStatusProgress(ride.status)}
            sx={{
              height: 8,
              borderRadius: 4,
              backgroundColor: '#e0e0e0',
              '& .MuiLinearProgress-bar': {
                borderRadius: 4,
                background: 'linear-gradient(90deg, #1DB954 0%, #1aa34a 100%)',
              },
            }}
          />
        </Box>

        {/* Ride Details Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {ride.fare && (
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ background: 'linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%)', border: '1px solid #ffc107' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AttachMoney sx={{ fontSize: 28, color: '#f57c00' }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        Fare
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#f57c00' }}>
                        ${Number(ride.fare).toFixed(2)}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}

          {ride.distance && (
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ background: 'linear-gradient(135deg, #d1ecf1 0%, #bee5eb 100%)', border: '1px solid #17a2b8' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Route sx={{ fontSize: 28, color: '#17a2b8' }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        Distance
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#17a2b8' }}>
                        {Number(ride.distance).toFixed(2)} km
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}

          {ride.status === 'in-progress' && rideDuration > 0 && (
            <Grid item xs={12} sm={6} md={4}>
              <Card sx={{ background: 'linear-gradient(135deg, #e7d5ff 0%, #d4b3ff 100%)', border: '1px solid #9c27b0' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AccessTime sx={{ fontSize: 28, color: '#9c27b0' }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        Duration
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 700, color: '#9c27b0' }}>
                        {formatDuration(rideDuration)}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>

        {/* Location Information */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {ride.pickupAddress && (
            <Grid item xs={12} md={6}>
              <Card sx={{ border: '2px solid #1DB954' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <LocationOn sx={{ color: '#1DB954', mt: 0.5 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                        Pickup Location
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>
                        {ride.pickupAddress}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}

          {ride.dropoffAddress && (
            <Grid item xs={12} md={6}>
              <Card sx={{ border: '2px solid #E50914' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <LocationOn sx={{ color: '#E50914', mt: 0.5 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                        Dropoff Location
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>
                        {ride.dropoffAddress}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>

        {/* Map */}
        <Box sx={{ mb: 3, borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)' }}>
          <MapView 
            center={center} 
            zoom={13} 
            markers={markers} 
            route={route}
            height="450px" 
          />
        </Box>

        {/* Status Alerts */}
        {ride.status === 'accepted' && (
          <Alert severity="info" sx={{ mb: 3, borderRadius: 2 }} icon={<Person />}>
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Ride accepted! Navigate to the pickup location and start the ride when you arrive.
            </Typography>
          </Alert>
        )}

        {ride.status === 'in-progress' && (
          <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }} icon={<Navigation />}>
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Ride in progress. Navigate to the dropoff location.
            </Typography>
          </Alert>
        )}

        {ride.status === 'completed' && (
          <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }} icon={<CheckCircle />}>
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Ride completed successfully! Payment has been processed.
            </Typography>
          </Alert>
        )}

        {/* Action Buttons */}
        {ride.status === 'accepted' && (
          <Button
            variant="contained"
            fullWidth
            onClick={handleStartRide}
            disabled={startRideMutation.isPending}
            sx={{
              mt: 2,
              py: 1.5,
              background: 'linear-gradient(135deg, #1DB954 0%, #1aa34a 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #1aa34a 0%, #178a3f 100%)',
              },
            }}
            startIcon={<PlayArrow />}
          >
            {startRideMutation.isPending ? 'Starting Ride...' : 'Start Ride'}
          </Button>
        )}

        {ride.status === 'in-progress' && (
          <Button
            variant="contained"
            fullWidth
            onClick={handleCompleteRide}
            disabled={completeRideMutation.isPending}
            sx={{
              mt: 2,
              py: 1.5,
              background: 'linear-gradient(135deg, #1DB954 0%, #1aa34a 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #1aa34a 0%, #178a3f 100%)',
              },
            }}
            startIcon={<Stop />}
          >
            {completeRideMutation.isPending ? 'Completing Ride...' : 'Complete Ride'}
          </Button>
        )}

        {ride.status === 'completed' && (
          <Button
            variant="contained"
            fullWidth
            onClick={() => navigate('/driver/dashboard')}
            sx={{
              mt: 2,
              py: 1.5,
              background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
              },
            }}
            startIcon={<Navigation />}
          >
            Back to Dashboard
          </Button>
        )}
      </Paper>

      {/* Rating Modal */}
      {ride?.riderId && (
        <RatingModal
          open={showRatingModal}
          onClose={() => {
            setShowRatingModal(false);
            if (ride.status === 'completed') {
              setTimeout(() => {
                navigate('/driver/dashboard');
              }, 1000);
            }
          }}
          rideId={ride.id}
          ratedUserId={ride.riderId}
          ratedUserName="Rider"
          ratedUserRole="rider"
          onRatingSubmitted={() => {
            setHasRated(true);
            setShowRatingModal(false);
            setTimeout(() => {
              navigate('/driver/dashboard');
            }, 1000);
          }}
        />
      )}
    </Box>
  );
};

