import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, Button, CircularProgress, Alert, Chip, Card, CardContent, Grid, LinearProgress, Container, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from '@mui/material';
import { LocationOn, Navigation, Cancel, CheckCircle, AccessTime, AttachMoney, Route, Star, Warning } from '@mui/icons-material';
import { MapView } from '../../components/map/MapView';
import { useRide } from '../../hooks/useRide';
import { useCancelRide } from '../../hooks/useRide';
import { Loading } from '../../components/common/Loading';
import { RatingModal } from '../../components/rating/RatingModal';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToastContext } from '../../components/common/ToastContainer';
import { CancellationDialog } from '../../components/ride/CancellationDialog';
import { RideReceipt } from '../../components/ride/RideReceipt';
import { DriverDetails } from '../../components/ride/DriverDetails';
import { RideTimeline } from '../../components/ride/RideTimeline';

export const ActiveRide: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { ride, isLoading } = useRide(id);
  const cancelRideMutation = useCancelRide();
  const { socket, onRideUpdate, onNotification } = useSocket();
  const toast = useToastContext();
  const [driverLocation, setDriverLocation] = useState<[number, number] | null>(null);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [hasRated, setHasRated] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const prevMarkersRef = useRef<string>(''); // Must be called before any conditional returns

  useEffect(() => {
    // Get driver location from ride data (updated via WebSocket in useRide hook)
    if (ride?.driverId) {
      const location = (ride as any).driverLocation;
      if (location?.latitude && location?.longitude) {
        setDriverLocation([location.latitude, location.longitude]);
      } else if (ride.status === 'accepted' || ride.status === 'in-progress') {
        // Fallback to pickup location if driver location not available yet
        if (ride.pickupLatitude && ride.pickupLongitude) {
          setDriverLocation([ride.pickupLatitude, ride.pickupLongitude]);
        }
      }
    } else {
      setDriverLocation(null);
    }

    // Auto-show rating modal when ride is completed (only once)
    if (ride?.status === 'completed' && ride?.driverId && !hasRated && user?.role === 'rider') {
      // Small delay to let user see completion message
      const timer = setTimeout(() => {
        setShowRatingModal(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [ride, hasRated, user?.role]);

  // Listen for real-time ride updates
  useEffect(() => {
    if (!socket || !onRideUpdate) return;

    const cleanup = onRideUpdate((data) => {
      if (data.rideId === id) {
        // Show toast notification for status changes
        if (data.status === 'accepted') {
          toast.showSuccess('Driver accepted your ride!');
        } else if (data.status === 'in-progress') {
          toast.showInfo('Ride started!');
        } else if (data.status === 'completed') {
          toast.showSuccess('Ride completed!');
        } else if (data.status === 'cancelled') {
          toast.showWarning('Ride was cancelled');
        }
      }
    });

    return cleanup;
  }, [socket, onRideUpdate, id, toast]);

  // Listen for notifications
  useEffect(() => {
    if (!socket || !onNotification) return;

    const cleanup = onNotification((data) => {
      if (data.type === 'ride') {
        toast.showInfo(data.message || 'Ride update');
      }
    });

    return cleanup;
  }, [socket, onNotification, toast]);

  const handleCancelClick = () => {
    setShowCancelDialog(true);
  };

  const handleCancelConfirm = async (reason: string) => {
    if (!id) return;
    setCancelling(true);
    try {
      await cancelRideMutation.mutateAsync(id);
      setShowCancelDialog(false);
      toast.showInfo(`Ride cancelled. Reason: ${reason}`);
      navigate('/');
    } catch (error) {
      console.error('Cancel ride error:', error);
      setCancelling(false);
    }
  };

  const handleCancelCancel = () => {
    setShowCancelDialog(false);
  };

  if (isLoading) {
    return <Loading />;
  }

  if (!ride) {
    return (
      <Box>
        <Alert severity="error">Ride not found</Alert>
        <Button onClick={() => navigate('/')} sx={{ mt: 2 }}>
          Go Home
        </Button>
      </Box>
    );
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

  // Center map on driver if available, otherwise on pickup
  const center: { lat: number; lng: number } = driverLocation
    ? { lat: driverLocation[0], lng: driverLocation[1] }
    : pickupLat && pickupLng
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

  if (driverLocation && driverLocation.length === 2) {
    const driverPos: [number, number] = [Number(driverLocation[0]), Number(driverLocation[1])];
    if (!isNaN(driverPos[0]) && !isNaN(driverPos[1])) {
      markers.push({
        position: driverPos,
        title: 'Driver',
        type: 'driver' as const,
        animated: true,
      });
    }
  }
  
  // Debug logging (only log when markers change, not on every render)
  const markersKey = JSON.stringify(markers.map(m => ({ type: m.type, pos: m.position })));
  if (process.env.NODE_ENV === 'development' && markersKey !== prevMarkersRef.current) {
    prevMarkersRef.current = markersKey;
    console.log('ActiveRide markers updated:', {
      markersCount: markers.length,
      markers,
    });
  }

  // Route for visualization - use driver location if available and ride is in progress
  const route = (() => {
    if (!pickupLat || !pickupLng || !dropoffLat || !dropoffLng) {
      return undefined;
    }
    
    // If ride is in progress and driver location is available, show route from driver to dropoff
    if ((ride.status === 'in-progress' || ride.status === 'accepted') && driverLocation) {
      return {
        from: driverLocation as [number, number],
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
      case 'pending':
        return 25;
      case 'accepted':
        return 50;
      case 'in-progress':
        return 75;
      case 'completed':
        return 100;
      default:
        return 0;
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 1, sm: 2, md: 3 } }}>
        <Box sx={{ pt: { xs: 2, sm: 3, md: 4 }, pb: { xs: 1, sm: 2 } }}>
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
              fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' },
              px: { xs: 1, sm: 0 },
            }}
          >
            Active Ride
          </Typography>
        </Box>

        <Paper 
          elevation={0}
          sx={{ 
            p: { xs: 2, sm: 3, md: 4 }, 
            mt: { xs: 1, sm: 2 },
            mx: { xs: 1, sm: 0 },
            background: 'white',
            borderRadius: { xs: 2, sm: 3, md: 4 },
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
          }}
        >
        {/* Status Header */}
        <Box sx={{ mb: { xs: 2, sm: 3, md: 4 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: { xs: 1, sm: 0 } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
              <Navigation sx={{ fontSize: { xs: 24, sm: 28, md: 32 }, color: 'primary.main' }} />
              <Typography 
                variant="h5" 
                sx={{ 
                  fontWeight: 600,
                  fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' },
                }}
              >
                Ride Status
              </Typography>
            </Box>
            <Chip
              label={ride.status.toUpperCase().replace('-', ' ')}
              color={getStatusColor(ride.status) as any}
              sx={{ 
                fontWeight: 600,
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                px: 1,
              }}
              icon={
                ride.status === 'completed' ? <CheckCircle /> :
                ride.status === 'in-progress' ? <AccessTime /> :
                <CircularProgress size={16} />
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
        <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: { xs: 2, sm: 3 } }}>
          {ride.fare && (
            <Grid item xs={12} sm={6}>
              <Card sx={{ background: 'linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%)', border: '1px solid #ffc107' }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <AttachMoney sx={{ fontSize: { xs: 24, sm: 28 }, color: '#f57c00' }} />
                    <Box>
                      <Typography 
                        variant="caption" 
                        color="text.secondary" 
                        sx={{ display: 'block', fontSize: { xs: '0.7rem', sm: '0.75rem' } }}
                      >
                        Estimated Fare
                      </Typography>
                      <Typography 
                        variant="h5" 
                        sx={{ 
                          fontWeight: 700, 
                          color: '#f57c00',
                          fontSize: { xs: '1.25rem', sm: '1.5rem', md: '1.75rem' },
                        }}
                      >
                        ${Number(ride.fare).toFixed(2)}
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}
          {ride.distance && (
            <Grid item xs={12} sm={6}>
              <Card sx={{ background: 'linear-gradient(135deg, #d1ecf1 0%, #bee5eb 100%)', border: '1px solid #17a2b8' }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Route sx={{ fontSize: { xs: 24, sm: 28 }, color: '#17a2b8' }} />
                    <Box>
                      <Typography 
                        variant="caption" 
                        color="text.secondary" 
                        sx={{ display: 'block', fontSize: { xs: '0.7rem', sm: '0.75rem' } }}
                      >
                        Distance
                      </Typography>
                      <Typography 
                        variant="h5" 
                        sx={{ 
                          fontWeight: 700, 
                          color: '#17a2b8',
                          fontSize: { xs: '1.25rem', sm: '1.5rem', md: '1.75rem' },
                        }}
                      >
                        {Number(ride.distance).toFixed(2)} km
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>

        {/* Map */}
        <Box sx={{ 
          mb: { xs: 2, sm: 3 }, 
          borderRadius: { xs: 2, sm: 3 }, 
          overflow: 'hidden', 
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)',
        }}>
          <MapView
            center={center}
            zoom={driverLocation ? 16 : ride.status === 'in-progress' ? 14 : 13}
            markers={markers}
            route={route}
            height={{ xs: '350px', sm: '400px', md: '450px' }}
          />
        </Box>

        {/* Driver Details & Timeline */}
        <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 3 }}>
          {ride.driverId && (
            <Grid item xs={12} md={6}>
              <DriverDetails
                driver={(ride as any).driver || {
                  id: ride.driverId,
                  name: (ride as any).driverName,
                  vehicle: (ride as any).driverVehicle,
                }}
              />
            </Grid>
          )}
          <Grid item xs={12} md={ride.driverId ? 6 : 12}>
            <RideTimeline ride={ride} />
          </Grid>
        </Grid>

        {/* Status Alerts */}
        {ride.status === 'pending' && (
          <Alert 
            severity="info" 
            sx={{ mb: 3, borderRadius: 2 }}
            icon={<CircularProgress size={20} />}
          >
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Waiting for a driver to accept your ride request...
            </Typography>
          </Alert>
        )}

        {ride.status === 'accepted' && (
          <Alert 
            severity="success" 
            sx={{ mb: 3, borderRadius: 2 }}
            icon={<CheckCircle />}
          >
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Driver has accepted your ride! They're on their way to pick you up.
            </Typography>
          </Alert>
        )}

        {ride.status === 'in-progress' && (
          <Alert 
            severity="info" 
            sx={{ mb: 3, borderRadius: 2 }}
            icon={<Navigation />}
          >
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Ride in progress. You're on your way to the destination.
            </Typography>
          </Alert>
        )}

        {ride.status === 'completed' && (
          <Alert 
            severity="success" 
            sx={{ mb: 3, borderRadius: 2 }}
            icon={<CheckCircle />}
          >
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              Ride completed! Thank you for using our service.
            </Typography>
          </Alert>
        )}

        {/* Action Buttons */}
        {(ride.status === 'pending' || ride.status === 'accepted') && (
          <Button
            variant="outlined"
            color="error"
            fullWidth
            onClick={handleCancelClick}
            disabled={cancelRideMutation.isPending || cancelling}
            sx={{ 
              mt: { xs: 1, sm: 2 },
              py: { xs: 1.5, sm: 1.5 },
              minHeight: { xs: '48px', sm: '44px' },
              fontSize: { xs: '0.875rem', sm: '1rem' },
              borderWidth: 2,
              '&:hover': {
                borderWidth: 2,
              },
            }}
            startIcon={<Cancel />}
          >
            {cancelling || cancelRideMutation.isPending ? 'Cancelling...' : 'Cancel Ride'}
          </Button>
        )}

        {ride.status === 'completed' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 1.5, sm: 2 }, mt: { xs: 1, sm: 2 } }}>
            {ride.driverId && !hasRated && (
              <Button
                variant="contained"
                fullWidth
                onClick={() => setShowRatingModal(true)}
                sx={{ 
                  py: { xs: 1.5, sm: 1.5 },
                  minHeight: { xs: '48px', sm: '44px' },
                  fontSize: { xs: '0.875rem', sm: '1rem' },
                  background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
                  color: '#000',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #FFA500 0%, #FF8C00 100%)',
                  },
                }}
                startIcon={<Star />}
              >
                Rate Your Driver
              </Button>
            )}
            <Button
              variant="outlined"
              fullWidth
              onClick={() => setShowReceipt(true)}
              sx={{ 
                py: { xs: 1.5, sm: 1.5 },
                minHeight: { xs: '48px', sm: '44px' },
                fontSize: { xs: '0.875rem', sm: '1rem' },
                mb: 2,
              }}
              startIcon={<AttachMoney />}
            >
              View Receipt
            </Button>
            <Button
              variant="contained"
              fullWidth
              onClick={() => navigate('/')}
              sx={{ 
                py: { xs: 1.5, sm: 1.5 },
                minHeight: { xs: '48px', sm: '44px' },
                fontSize: { xs: '0.875rem', sm: '1rem' },
                background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
                },
              }}
              startIcon={<LocationOn />}
            >
              Book Another Ride
            </Button>
          </Box>
        )}
      </Paper>

      {/* Cancel Confirmation Dialog */}
      <CancellationDialog
        open={showCancelDialog}
        onClose={handleCancelCancel}
        onConfirm={handleCancelConfirm}
        rideStatus={ride?.status}
      />

      {/* Receipt Dialog */}
      {ride?.status === 'completed' && (
        <Dialog
          open={showReceipt}
          onClose={() => setShowReceipt(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogContent sx={{ p: 0 }}>
            <RideReceipt
              ride={ride}
              onClose={() => setShowReceipt(false)}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Rating Modal */}
      {ride?.driverId && (
        <RatingModal
          open={showRatingModal}
          onClose={() => setShowRatingModal(false)}
          rideId={ride.id}
          ratedUserId={ride.driverId}
          ratedUserName="Driver" // Placeholder - could fetch driver name if needed
          ratedUserRole="driver"
          onRatingSubmitted={() => {
            setHasRated(true);
            setShowRatingModal(false);
          }}
        />
      )}
      </Container>
    </Box>
  );
};

