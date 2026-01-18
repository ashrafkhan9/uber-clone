import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Paper, Button, Switch, FormControlLabel, Alert, Card, CardContent, Grid, Chip, Avatar, Divider, Container } from '@mui/material';
import { DirectionsCar, LocalTaxi, CheckCircle, Cancel, LocationOn, AttachMoney, Route, PlayArrow, Visibility } from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { driversApi } from '../../services/api/drivers';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { ridesApi } from '../../services/api/rides';
import { useSocket } from '../../context/SocketContext';
import { Loading } from '../../components/common/Loading';

export const DriverDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(false);
  const [pendingRides, setPendingRides] = useState<any[]>([]);
  const [activeRide, setActiveRide] = useState<any | null>(null);

  // Get driver profile
  const { data: driverProfile, isLoading: profileLoading, error: profileError } = useQuery({
    queryKey: ['driver', 'profile'],
    queryFn: () => driversApi.getDriverProfile(),
    enabled: user?.role === 'driver',
    retry: false, // Don't retry on 404
  });

  // Initialize driver status from profile
  useEffect(() => {
    if (driverProfile?.data) {
      setIsOnline(driverProfile.data.status === 'online');
    }
  }, [driverProfile]);

  // Fetch pending rides (only when online)
  const { data: pendingRidesData, refetch: refetchPendingRides } = useQuery({
    queryKey: ['rides', 'pending'],
    queryFn: () => ridesApi.getPendingRides(),
    enabled: user?.role === 'driver' && isOnline && !!driverProfile?.data,
    refetchInterval: isOnline ? 5000 : false, // Poll every 5 seconds when online
  });

  // Fetch ride history to find active rides
  const { data: rideHistoryData } = useQuery({
    queryKey: ['rides', 'history'],
    queryFn: () => ridesApi.getRideHistory(),
    enabled: !!driverProfile?.data,
    refetchInterval: 5000, // Poll every 5 seconds
  });

  // Update pending rides when data changes
  useEffect(() => {
    if (pendingRidesData?.data) {
      console.log('Pending rides fetched:', pendingRidesData.data);
      setPendingRides(pendingRidesData.data);
    } else if (pendingRidesData) {
      console.log('No pending rides data:', pendingRidesData);
      setPendingRides([]);
    }
  }, [pendingRidesData]);

  // Find active ride (accepted or in-progress)
  useEffect(() => {
    if (rideHistoryData?.data) {
      const active = rideHistoryData.data.find(
        (ride: any) => ride.status === 'accepted' || ride.status === 'in-progress'
      );
      setActiveRide(active || null);
    }
  }, [rideHistoryData]);

  // Update driver status mutation
  const updateStatusMutation = useMutation({
    mutationFn: (status: 'online' | 'offline') => driversApi.updateStatus(status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driver', 'profile'] });
    },
  });

  // Listen for ride requests via WebSocket
  useEffect(() => {
    if (!socket || !isConnected || !isOnline) return;

    const handleRideRequest = (data: any) => {
      console.log('New ride request via WebSocket:', data);
      // Check if ride already exists
      setPendingRides((prev) => {
        const exists = prev.some((ride) => ride.id === data.id);
        if (!exists) {
          return [...prev, data];
        }
        return prev;
      });
      // Refetch to get latest data
      refetchPendingRides();
    };

    socket.on('ride-request', handleRideRequest);

    return () => {
      socket.off('ride-request', handleRideRequest);
    };
  }, [socket, isConnected, isOnline, refetchPendingRides]);

  const handleToggleStatus = async () => {
    const newStatus = !isOnline;
    setIsOnline(newStatus);
    
    try {
      await updateStatusMutation.mutateAsync(newStatus ? 'online' : 'offline');
    } catch (error) {
      console.error('Error updating status:', error);
      setIsOnline(!newStatus); // Revert on error
    }
  };

  const handleAcceptRide = async (rideId: string) => {
    try {
      await ridesApi.acceptRide(rideId);
      setPendingRides((prev) => prev.filter((ride) => ride.id !== rideId));
      queryClient.invalidateQueries({ queryKey: ['rides'] });
      queryClient.invalidateQueries({ queryKey: ['rides', 'pending'] });
      queryClient.invalidateQueries({ queryKey: ['rides', 'history'] });
      refetchPendingRides();
      // Navigate to active ride page
      navigate(`/driver/ride/${rideId}`);
    } catch (error) {
      console.error('Error accepting ride:', error);
    }
  };

  if (profileLoading) {
    return <Loading />;
  }

  // Check if profile doesn't exist (404) or if there's an error
  if (!driverProfile?.data || (profileError as any)?.response?.status === 404) {
    return (
      <Box>
        <Alert severity="warning" sx={{ mb: 2 }}>
          You need to complete your driver profile first.
        </Alert>
        <Typography variant="body2" color="text.secondary">
          Please register your driver profile with your license number and vehicle information.
        </Typography>
        <Button
          variant="contained"
          sx={{ mt: 2 }}
          onClick={() => navigate('/driver/register')}
        >
          Register Driver Profile
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Box sx={{ pt: 4, pb: 2, px: { xs: 1, sm: 2 } }}>
          <Typography 
            variant="h3" 
            gutterBottom 
            sx={{ 
              fontWeight: 700, 
              background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              mb: 1
            }}
          >
            Driver Dashboard
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
            Welcome back, {user?.name} 🚗
          </Typography>
        </Box>

        <Grid container spacing={3} sx={{ mt: 1, px: { xs: 1, sm: 2 } }}>
        {/* Status Toggle Card */}
        <Grid item xs={12} md={6}>
          <Paper 
            elevation={0}
            sx={{ 
              p: 4,
              background: isOnline 
                ? 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)'
                : 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
              border: isOnline ? '2px solid #1DB954' : '2px solid #e0e0e0',
              transition: 'all 0.3s ease',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Avatar 
                sx={{ 
                  bgcolor: isOnline ? '#1DB954' : '#9e9e9e',
                  width: 56,
                  height: 56,
                  mr: 2,
                  transition: 'all 0.3s ease',
                }}
              >
                <LocalTaxi sx={{ fontSize: 32 }} />
              </Avatar>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Driver Status
                </Typography>
                <Chip
                  label={isOnline ? 'ONLINE' : 'OFFLINE'}
                  color={isOnline ? 'success' : 'default'}
                  sx={{ 
                    mt: 0.5,
                    fontWeight: 600,
                    fontSize: '0.75rem',
                  }}
                />
              </Box>
            </Box>
            <Divider sx={{ my: 2 }} />
            <FormControlLabel
              control={
                <Switch
                  checked={isOnline}
                  onChange={handleToggleStatus}
                  color="success"
                  size="medium"
                  sx={{
                    '& .MuiSwitch-switchBase.Mui-checked': {
                      color: '#1DB954',
                    },
                    '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                      backgroundColor: '#1DB954',
                    },
                  }}
                />
              }
              label={
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {isOnline ? 'Accepting Rides' : 'Not Accepting Rides'}
                </Typography>
              }
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              {isOnline
                ? '✅ You are online and will receive ride requests'
                : '⏸️ You are offline and will not receive ride requests'}
            </Typography>
          </Paper>
        </Grid>

        {/* Vehicle Info Card */}
        <Grid item xs={12} md={6}>
          <Paper 
            elevation={0}
            sx={{ 
              p: 4,
              background: 'linear-gradient(135deg, #ffffff 0%, #f8f9fa 100%)',
              border: '2px solid #e0e0e0',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Avatar 
                sx={{ 
                  bgcolor: 'primary.main',
                  width: 56,
                  height: 56,
                  mr: 2,
                }}
              >
                <DirectionsCar sx={{ fontSize: 32 }} />
              </Avatar>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Vehicle Information
              </Typography>
            </Box>
            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ minWidth: 80 }}>
                  Vehicle:
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {driverProfile.data.vehicleType} - {driverProfile.data.vehicleModel}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ minWidth: 80 }}>
                  Plate:
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {driverProfile.data.vehiclePlate}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ minWidth: 80 }}>
                  Status:
                </Typography>
                <Chip
                  label={driverProfile.data.isVerified ? 'Verified' : 'Pending'}
                  color={driverProfile.data.isVerified ? 'success' : 'warning'}
                  size="small"
                />
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* Active Ride */}
        {activeRide && (
          <Grid item xs={12}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                background: 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)',
                border: '2px solid #1DB954',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <PlayArrow sx={{ fontSize: 32, color: '#1DB954', mr: 2 }} />
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 600, color: '#155724' }}>
                      Active Ride
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {activeRide.status === 'accepted' ? 'Ready to start' : 'In progress'}
                    </Typography>
                  </Box>
                </Box>
                <Chip
                  label={activeRide.status.toUpperCase().replace('-', ' ')}
                  color="success"
                  sx={{ fontWeight: 600 }}
                />
              </Box>
              {activeRide.pickupAddress && (
                <Typography variant="body2" sx={{ mb: 1 }}>
                  <strong>Pickup:</strong> {activeRide.pickupAddress}
                </Typography>
              )}
              {activeRide.dropoffAddress && (
                <Typography variant="body2" sx={{ mb: 2 }}>
                  <strong>Dropoff:</strong> {activeRide.dropoffAddress}
                </Typography>
              )}
              {activeRide.fare && (
                <Typography variant="h6" sx={{ mb: 2, color: '#155724' }}>
                  Fare: ${Number(activeRide.fare).toFixed(2)}
                </Typography>
              )}
              <Button
                variant="contained"
                fullWidth
                onClick={() => navigate(`/driver/ride/${activeRide.id}`)}
                sx={{
                  background: 'linear-gradient(135deg, #1DB954 0%, #1aa34a 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #1aa34a 0%, #178a3f 100%)',
                  },
                }}
                startIcon={<Visibility />}
              >
                View & Manage Ride
              </Button>
            </Paper>
          </Grid>
        )}

        {/* Pending Ride Requests */}
        <Grid item xs={12}>
          <Paper 
            elevation={0}
            sx={{ 
              p: 4,
              background: 'white',
              border: '2px solid #e0e0e0',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Route sx={{ fontSize: 32, color: 'primary.main', mr: 2 }} />
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                Pending Ride Requests
              </Typography>
              {pendingRides.length > 0 && (
                <Chip
                  label={pendingRides.length}
                  color="primary"
                  sx={{ ml: 2, fontWeight: 600 }}
                />
              )}
            </Box>
            {pendingRides.length === 0 ? (
              <Box 
                sx={{ 
                  textAlign: 'center', 
                  py: 6,
                  background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
                  borderRadius: 2,
                }}
              >
                <LocalTaxi sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No pending ride requests
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {!isOnline && 'Go online to receive ride requests.'}
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {pendingRides.map((ride) => (
                  <Grid item xs={12} md={6} key={ride.id}>
                    <Card 
                      sx={{ 
                        border: '2px solid #1DB954',
                        background: 'linear-gradient(135deg, #ffffff 0%, #f0f8f4 100%)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-4px)',
                          boxShadow: '0 8px 24px rgba(29, 185, 84, 0.2)',
                        },
                      }}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                          <Avatar sx={{ bgcolor: '#1DB954', mr: 2 }}>
                            <LocationOn />
                          </Avatar>
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            New Ride Request
                          </Typography>
                        </Box>
                        <Divider sx={{ my: 2 }} />
                        {ride.fare && (
                          <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                            <AttachMoney sx={{ color: '#1DB954', mr: 1 }} />
                            <Typography variant="body1" sx={{ fontWeight: 600, fontSize: '1.2rem' }}>
                              ${Number(ride.fare).toFixed(2)}
                            </Typography>
                          </Box>
                        )}
                        {ride.distance && (
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                            <strong>Distance:</strong> {Number(ride.distance).toFixed(2)} km
                          </Typography>
                        )}
                        {ride.pickup_address && (
                          <Box sx={{ mb: 1.5 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                              Pickup:
                            </Typography>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {ride.pickup_address}
                            </Typography>
                          </Box>
                        )}
                        {ride.dropoff_address && (
                          <Box sx={{ mb: 2 }}>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                              Dropoff:
                            </Typography>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {ride.dropoff_address}
                            </Typography>
                          </Box>
                        )}
                        <Box sx={{ display: 'flex', gap: 1, mt: 3 }}>
                          <Button
                            variant="contained"
                            size="medium"
                            onClick={() => handleAcceptRide(ride.id)}
                            fullWidth
                            startIcon={<CheckCircle />}
                            sx={{
                              background: 'linear-gradient(135deg, #1DB954 0%, #1aa34a 100%)',
                              '&:hover': {
                                background: 'linear-gradient(135deg, #1aa34a 0%, #178a3f 100%)',
                              },
                            }}
                          >
                            Accept
                          </Button>
                          <Button
                            variant="outlined"
                            size="medium"
                            onClick={() => setPendingRides((prev) => prev.filter((r) => r.id !== ride.id))}
                            startIcon={<Cancel />}
                            sx={{
                              borderColor: '#e0e0e0',
                              '&:hover': {
                                borderColor: '#d32f2f',
                                color: '#d32f2f',
                              },
                            }}
                          >
                            Decline
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Paper>
        </Grid>
      </Grid>
      </Container>
    </Box>
  );
};

