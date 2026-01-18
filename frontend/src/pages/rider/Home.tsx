import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Box, Typography, Paper, Button, Alert, Container, Grid, Card, CardContent, Fade, Chip, CircularProgress } from '@mui/material';
import { LocationOn, Navigation, CheckCircle, AttachMoney, Route, AccessTime } from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { ridesApi } from '../../services/api/rides';
import { Location } from '../../types';
import { LocationPicker } from '../../components/map/LocationPicker';
import { RideTypeSelector, RIDE_TYPES } from '../../components/ride/RideTypeSelector';
import { getDirections, getRouteInfo } from '../../services/mapbox/directions';
import { calculateFareFromRoute, formatFare, formatDistance, formatDuration, FareEstimate } from '../../utils/fareCalculator';

export const RiderHome: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [pickupLocation, setPickupLocation] = useState<Location | null>(null);
  const [dropoffLocation, setDropoffLocation] = useState<Location | null>(null);
  const [showFavorites, setShowFavorites] = useState(false);
  const [favoriteLocations, setFavoriteLocations] = useState<Array<{ id: string; name: string; address: string; lat: number; lng: number }>>(() => {
    const saved = localStorage.getItem('favoriteLocations');
    return saved ? JSON.parse(saved) : [];
  });

  // Load locations from navigation state (for re-ride)
  useEffect(() => {
    if (location.state) {
      const { pickupLocation: prePickup, dropoffLocation: preDropoff } = location.state as any;
      if (prePickup) {
        setPickupLocation(prePickup);
      }
      if (preDropoff) {
        setDropoffLocation(preDropoff);
      }
    }
  }, [location.state]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fareEstimate, setFareEstimate] = useState<FareEstimate | null>(null);
  const [calculatingFare, setCalculatingFare] = useState(false);
  const [selectedRideType, setSelectedRideType] = useState<string>('uberx');
  const fareCalculationTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  // Calculate fare estimate when locations change
  useEffect(() => {
    // Clear previous timeout
    if (fareCalculationTimeoutRef.current) {
      clearTimeout(fareCalculationTimeoutRef.current);
    }

    // Reset fare estimate if locations are not both selected
    if (!pickupLocation || !dropoffLocation) {
      setFareEstimate(null);
      return;
    }

    // Debounce fare calculation
    setCalculatingFare(true);
    fareCalculationTimeoutRef.current = setTimeout(async () => {
      try {
        const from: [number, number] = [pickupLocation.latitude, pickupLocation.longitude];
        const to: [number, number] = [dropoffLocation.latitude, dropoffLocation.longitude];

        const directions = await getDirections(from, to);
        if (directions) {
          const routeInfo = getRouteInfo(directions);
          if (routeInfo) {
            const selectedType = RIDE_TYPES.find(t => t.id === selectedRideType);
            const baseFare = selectedType?.baseFare || 2.5;
            const perKmRate = selectedType?.perKmRate || 1.5;
            const estimate = calculateFareFromRoute(routeInfo.distance, routeInfo.duration, baseFare, perKmRate);
            setFareEstimate(estimate);
          } else {
            setFareEstimate(null);
          }
        } else {
          setFareEstimate(null);
        }
      } catch (error) {
        console.error('Error calculating fare estimate:', error);
        setFareEstimate(null);
      } finally {
        setCalculatingFare(false);
      }
    }, 500); // Debounce for 500ms

    return () => {
      if (fareCalculationTimeoutRef.current) {
        clearTimeout(fareCalculationTimeoutRef.current);
      }
    };
  }, [pickupLocation, dropoffLocation, selectedRideType]);

  const handleRequestRide = async () => {
    console.log('Request Ride button clicked');
    console.log('Pickup Location:', pickupLocation);
    console.log('Dropoff Location:', dropoffLocation);

    if (!pickupLocation || !dropoffLocation) {
      setError('Please select both pickup and dropoff locations on the map');
      return;
    }

    if (!pickupLocation.latitude || !pickupLocation.longitude) {
      setError('Pickup location is invalid. Please select a valid location on the map.');
      return;
    }

    if (!dropoffLocation.latitude || !dropoffLocation.longitude) {
      setError('Dropoff location is invalid. Please select a valid location on the map.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      console.log('Calling createRide API...');
      const response = await ridesApi.createRide(pickupLocation, dropoffLocation);
      console.log('API Response:', response);
      
      if (response.success && response.data) {
        setSuccess('Ride requested successfully! Redirecting to ride page...');
        setPickupLocation(null);
        setDropoffLocation(null);
        // Navigate to active ride page
        setTimeout(() => {
          navigate(`/ride/${response.data.id}`);
        }, 1500);
      } else {
        const errorMsg = response.error || 'Failed to request ride';
        console.error('API Error:', errorMsg);
        setError(errorMsg);
      }
    } catch (err: any) {
      console.error('Exception caught:', err);
      const errorMsg = err.response?.data?.error || err.message || 'Failed to request ride';
      console.error('Error message:', errorMsg);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 1, sm: 2, md: 3 } }}>
        {/* Header Section */}
        <Box sx={{ pt: { xs: 2, sm: 3, md: 4 }, pb: { xs: 2, sm: 3 } }}>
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
            }}
          >
            Welcome back, {user?.name}! 👋
          </Typography>
          <Typography 
            variant="h6" 
            color="text.secondary" 
            sx={{ 
              fontWeight: 400,
              fontSize: { xs: '0.875rem', sm: '1rem', md: '1.25rem' },
            }}
          >
            Where would you like to go today?
          </Typography>
        </Box>

        {/* Status Alerts */}
        {error && (
          <Fade in={!!error}>
            <Alert 
              severity="error" 
              sx={{ mb: 3, borderRadius: 2 }} 
              onClose={() => setError('')}
            >
              {error}
            </Alert>
          </Fade>
        )}
        
        {success && (
          <Fade in={!!success}>
            <Alert 
              severity="success" 
              sx={{ mb: 3, borderRadius: 2 }} 
              onClose={() => setSuccess('')}
              icon={<CheckCircle />}
            >
              {success}
            </Alert>
          </Fade>
        )}

        {/* Main Booking Card */}
        <Paper 
          elevation={0} 
          sx={{ 
            p: { xs: 2, sm: 3, md: 4 }, 
            mt: { xs: 1, sm: 2 },
            background: 'white',
            borderRadius: { xs: 2, sm: 3, md: 4 },
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
            mb: 3,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', mb: { xs: 2, sm: 3 } }}>
            <Navigation sx={{ fontSize: { xs: 24, sm: 28, md: 32 }, color: 'primary.main', mr: { xs: 1, sm: 2 } }} />
            <Typography 
              variant="h5" 
              sx={{ 
                fontWeight: 600,
                fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' },
              }}
            >
              Book Your Ride
            </Typography>
          </Box>

          <Grid container spacing={{ xs: 2, sm: 3 }}>
            {/* Pickup Location */}
            <Grid item xs={12}>
              <Box sx={{ position: 'relative' }}>
                <Card 
                  sx={{ 
                    border: pickupLocation ? '2px solid #1DB954' : '2px solid transparent',
                    transition: 'all 0.3s ease',
                    background: pickupLocation ? 'rgba(29, 185, 84, 0.05)' : 'transparent',
                  }}
                >
                  <CardContent sx={{ p: 0 }}>
                    <LocationPicker
                      label="Pickup Location"
                      value={pickupLocation || undefined}
                      onChange={setPickupLocation}
                      height={{ xs: '250px', sm: '280px', md: '300px' }}
                    />
                  </CardContent>
                </Card>
                {favoriteLocations.length > 0 && (
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={showFavorites ? <Favorite /> : <FavoriteBorder />}
                    onClick={() => setShowFavorites(!showFavorites)}
                    sx={{ position: 'absolute', top: 8, right: 8, zIndex: 10, bgcolor: 'white' }}
                  >
                    Favorites
                  </Button>
                )}
              </Box>
              {showFavorites && favoriteLocations.length > 0 && (
                <Paper sx={{ p: 2, mt: 2, maxHeight: 200, overflow: 'auto' }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                    Favorite Locations
                  </Typography>
                  {favoriteLocations.map((fav) => (
                    <Button
                      key={fav.id}
                      fullWidth
                      variant="outlined"
                      size="small"
                      onClick={() => {
                        if (!pickupLocation) {
                          setPickupLocation({ latitude: fav.lat, longitude: fav.lng, address: fav.address });
                        } else if (!dropoffLocation) {
                          setDropoffLocation({ latitude: fav.lat, longitude: fav.lng, address: fav.address });
                        }
                        setShowFavorites(false);
                      }}
                      sx={{ mb: 1, justifyContent: 'flex-start', textTransform: 'none' }}
                    >
                      <LocationOn sx={{ mr: 1, fontSize: 20 }} />
                      <Box sx={{ textAlign: 'left', flex: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {fav.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {fav.address}
                        </Typography>
                      </Box>
                    </Button>
                  ))}
                </Paper>
              )}
            </Grid>

            {/* Dropoff Location */}
            <Grid item xs={12}>
              <Card 
                sx={{ 
                  border: dropoffLocation ? '2px solid #1DB954' : '2px solid transparent',
                  transition: 'all 0.3s ease',
                  background: dropoffLocation ? 'rgba(29, 185, 84, 0.05)' : 'transparent',
                }}
              >
                <CardContent sx={{ p: 0 }}>
                  <LocationPicker
                    label="Dropoff Location"
                    value={dropoffLocation || undefined}
                    onChange={setDropoffLocation}
                    height={{ xs: '250px', sm: '280px', md: '300px' }}
                  />
                </CardContent>
              </Card>
            </Grid>

            {/* Ride Type Selector */}
            {pickupLocation && dropoffLocation && (
              <Grid item xs={12}>
                <RideTypeSelector
                  selectedType={selectedRideType}
                  onSelectType={setSelectedRideType}
                />
              </Grid>
            )}

            {/* Fare Estimate Card */}
            {fareEstimate && (
              <Grid item xs={12}>
                <Card
                  sx={{
                    background: 'linear-gradient(135deg, #1DB954 0%, #17a844 100%)',
                    color: 'white',
                    borderRadius: 3,
                    p: { xs: 2, sm: 3 },
                    boxShadow: '0 4px 16px rgba(29, 185, 84, 0.3)',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <AttachMoney sx={{ fontSize: { xs: 24, sm: 28 } }} />
                      <Typography variant="h6" sx={{ fontWeight: 600, fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                        Estimated Fare
                      </Typography>
                    </Box>
                    <Typography 
                      variant="h4" 
                      sx={{ 
                        fontWeight: 700,
                        fontSize: { xs: '1.5rem', sm: '2rem', md: '2.5rem' },
                      }}
                    >
                      {formatFare(fareEstimate.totalFare)}
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Route sx={{ fontSize: 18, opacity: 0.9 }} />
                        <Box>
                          <Typography variant="caption" sx={{ opacity: 0.9, display: 'block' }}>
                            Distance
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {formatDistance(fareEstimate.distance)}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <AccessTime sx={{ fontSize: 18, opacity: 0.9 }} />
                        <Box>
                          <Typography variant="caption" sx={{ opacity: 0.9, display: 'block' }}>
                            Duration
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {formatDuration(fareEstimate.duration)}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                </Card>
              </Grid>
            )}

            {/* Calculating Fare Indicator */}
            {calculatingFare && pickupLocation && dropoffLocation && !fareEstimate && (
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, py: 2 }}>
                  <CircularProgress size={20} />
                  <Typography variant="body2" color="text.secondary">
                    Calculating fare estimate...
                  </Typography>
                </Box>
              </Grid>
            )}

            {/* Action Button */}
            <Grid item xs={12}>
              <Button
                variant="contained"
                fullWidth
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Button clicked, handler called');
                  handleRequestRide();
                }}
                disabled={loading || !pickupLocation || !dropoffLocation}
                sx={{ 
                  mt: { xs: 1, sm: 2 }, 
                  py: { xs: 1.5, sm: 2 },
                  fontSize: { xs: '1rem', sm: '1.1rem', md: '1.2rem' },
                  fontWeight: 600,
                  minHeight: { xs: '52px', sm: '56px' },
                  background: (pickupLocation && dropoffLocation) 
                    ? 'linear-gradient(135deg, #000000 0%, #333333 100%)'
                    : 'linear-gradient(135deg, #cccccc 0%, #999999 100%)',
                  '&:hover': {
                    background: (pickupLocation && dropoffLocation)
                      ? 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)'
                      : 'linear-gradient(135deg, #cccccc 0%, #999999 100%)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
                  },
                  '&:disabled': {
                    background: 'linear-gradient(135deg, #cccccc 0%, #999999 100%)',
                  },
                  transition: 'all 0.3s ease',
                }}
                size="large"
                startIcon={<LocationOn />}
              >
                {loading ? 'Requesting Ride...' : 'Request Ride'}
              </Button>
            </Grid>

            {/* Status Messages */}
            <Grid item xs={12}>
              {(!pickupLocation || !dropoffLocation) && (
                <Box 
                  sx={{ 
                    mt: { xs: 1, sm: 2 }, 
                    p: { xs: 1.5, sm: 2 }, 
                    borderRadius: 2,
                    background: 'linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%)',
                    border: '1px solid #ffc107',
                  }}
                >
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      textAlign: 'center', 
                      fontWeight: 500,
                      fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    }}
                  >
                    {!pickupLocation && !dropoffLocation 
                      ? '📍 Please select both pickup and dropoff locations on the maps above'
                      : !pickupLocation 
                      ? '📍 Please select a pickup location on the map'
                      : '📍 Please select a dropoff location on the map'}
                  </Typography>
                </Box>
              )}

              {pickupLocation && dropoffLocation && (
                <Box 
                  sx={{ 
                    mt: { xs: 1, sm: 2 }, 
                    p: { xs: 1.5, sm: 2 }, 
                    borderRadius: 2,
                    background: 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)',
                    border: '1px solid #1DB954',
                  }}
                >
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      textAlign: 'center', 
                      fontWeight: 500, 
                      color: '#155724',
                      fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    }}
                  >
                    ✅ Ready to book! Click the button above to request your ride.
                  </Typography>
                </Box>
              )}
            </Grid>
          </Grid>
        </Paper>
      </Container>
    </Box>
  );
};



