import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Chip,
  Button,
  Container,
  Grid,
  Tabs,
  Tab,
  Divider,
} from '@mui/material';
import {
  History,
  LocationOn,
  AttachMoney,
  Route,
  AccessTime,
  Visibility,
  Star,
  Share,
  Repeat,
  Favorite,
  FavoriteBorder,
} from '@mui/icons-material';
import { useRideHistory } from '../../hooks/useRide';
import { useAuth } from '../../context/AuthContext';
import { Loading } from '../../components/common/Loading';
import { Ride } from '../../types';
import { RideRatingDisplay } from '../../components/rating/RideRatingDisplay';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export const RideHistory: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: rideHistoryData, isLoading } = useRideHistory();
  const [tabValue, setTabValue] = useState(0);
  const [favoriteLocations, setFavoriteLocations] = useState<Array<{ id: string; name: string; address: string; lat: number; lng: number }>>(() => {
    const saved = localStorage.getItem('favoriteLocations');
    return saved ? JSON.parse(saved) : [];
  });

  const rides: Ride[] = rideHistoryData?.data || [];

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'cancelled':
        return 'error';
      case 'in-progress':
        return 'info';
      case 'accepted':
        return 'warning';
      case 'pending':
        return 'default';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredRides = () => {
    if (tabValue === 0) return rides; // All
    if (tabValue === 1) return rides.filter((r) => r.status === 'completed');
    if (tabValue === 2) return rides.filter((r) => r.status === 'cancelled');
    return rides;
  };

  const handleShareRide = (ride: Ride) => {
    const rideDetails = `Ride Details:
From: ${ride.pickupAddress || 'N/A'}
To: ${ride.dropoffAddress || 'N/A'}
Fare: $${Number(ride.fare || 0).toFixed(2)}
Distance: ${ride.distance ? `${Number(ride.distance).toFixed(2)} km` : 'N/A'}
Date: ${formatDate(ride.createdAt)}`;

    if (navigator.share) {
      navigator.share({
        title: 'My Ride Details',
        text: rideDetails,
      }).catch((err) => console.error('Error sharing:', err));
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(rideDetails);
      alert('Ride details copied to clipboard!');
    }
  };

  const handleReRide = (ride: Ride) => {
    // Navigate to home with pre-filled locations
    navigate('/', {
      state: {
        pickupLocation: {
          latitude: ride.pickupLatitude,
          longitude: ride.pickupLongitude,
          address: ride.pickupAddress,
        },
        dropoffLocation: {
          latitude: ride.dropoffLatitude,
          longitude: ride.dropoffLongitude,
          address: ride.dropoffAddress,
        },
      },
    });
  };

  const handleToggleFavorite = (ride: Ride, isPickup: boolean) => {
    const location = isPickup
      ? {
          id: `pickup-${ride.id}`,
          name: 'Pickup Location',
          address: ride.pickupAddress || 'Unknown',
          lat: ride.pickupLatitude,
          lng: ride.pickupLongitude,
        }
      : {
          id: `dropoff-${ride.id}`,
          name: 'Dropoff Location',
          address: ride.dropoffAddress || 'Unknown',
          lat: ride.dropoffLatitude,
          lng: ride.dropoffLongitude,
        };

    const isFavorite = favoriteLocations.some((fav) => fav.id === location.id);
    let updatedFavorites;

    if (isFavorite) {
      updatedFavorites = favoriteLocations.filter((fav) => fav.id !== location.id);
    } else {
      updatedFavorites = [...favoriteLocations, location];
    }

    setFavoriteLocations(updatedFavorites);
    localStorage.setItem('favoriteLocations', JSON.stringify(updatedFavorites));
  };

  const isLocationFavorite = (ride: Ride, isPickup: boolean) => {
    const id = isPickup ? `pickup-${ride.id}` : `dropoff-${ride.id}`;
    return favoriteLocations.some((fav) => fav.id === id);
  };

  if (isLoading) {
    return <Loading />;
  }

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Box sx={{ pt: 4, pb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <History sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
            <Typography
              variant="h3"
              sx={{
                fontWeight: 700,
                background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Ride History
            </Typography>
          </Box>
          <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
            View your past rides and trips
          </Typography>
        </Box>

        <Paper
          elevation={0}
          sx={{
            p: 3,
            background: 'white',
            borderRadius: 4,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
          }}
        >
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            sx={{
              borderBottom: 1,
              borderColor: 'divider',
              mb: 2,
            }}
          >
            <Tab label={`All (${rides.length})`} />
            <Tab
              label={`Completed (${rides.filter((r) => r.status === 'completed').length})`}
            />
            <Tab
              label={`Cancelled (${rides.filter((r) => r.status === 'cancelled').length})`}
            />
          </Tabs>

          <TabPanel value={tabValue} index={0}>
            {filteredRides().length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <History sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No rides yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Your ride history will appear here once you start booking rides.
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {filteredRides().map((ride) => (
                  <Grid item xs={12} key={ride.id}>
                    <Card
                      sx={{
                        border: '1px solid #e0e0e0',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                          transform: 'translateY(-2px)',
                        },
                      }}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                              Ride #{ride.id.slice(-8).toUpperCase()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(ride.createdAt)}
                            </Typography>
                          </Box>
                          <Chip
                            label={ride.status.toUpperCase().replace('-', ' ')}
                            color={getStatusColor(ride.status) as any}
                            size="small"
                            sx={{ fontWeight: 600 }}
                          />
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        <Grid container spacing={2}>
                          {ride.pickupAddress && (
                            <Grid item xs={12} sm={6}>
                              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <LocationOn sx={{ color: '#1DB954', mt: 0.5 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    Pickup
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {ride.pickupAddress}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}

                          {ride.dropoffAddress && (
                            <Grid item xs={12} sm={6}>
                              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <LocationOn sx={{ color: '#E50914', mt: 0.5 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    Dropoff
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {ride.dropoffAddress}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}
                        </Grid>

                        <Divider sx={{ my: 2 }} />

                        <Grid container spacing={2} sx={{ mb: 2 }}>
                          {ride.fare && (
                            <Grid item xs={6} sm={3}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <AttachMoney sx={{ color: '#ff9800', fontSize: 20 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                    Fare
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    ${Number(ride.fare).toFixed(2)}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}

                          {ride.distance && (
                            <Grid item xs={6} sm={3}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Route sx={{ color: '#2196F3', fontSize: 20 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                    Distance
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    {Number(ride.distance).toFixed(2)} km
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}

                          {ride.duration && (
                            <Grid item xs={6} sm={3}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <AccessTime sx={{ color: '#9c27b0', fontSize: 20 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                    Duration
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    {Math.round(Number(ride.duration) / 60)} min
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}
                        </Grid>

                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<Visibility />}
                            onClick={() => navigate(`/ride/${ride.id}`)}
                          >
                            View Details
                          </Button>
                          {ride.status === 'completed' && (
                            <>
                              <Button
                                variant="outlined"
                                size="small"
                                startIcon={<Repeat />}
                                onClick={() => handleReRide(ride)}
                                color="primary"
                              >
                                Re-ride
                              </Button>
                              <Button
                                variant="outlined"
                                size="small"
                                startIcon={<Share />}
                                onClick={() => handleShareRide(ride)}
                              >
                                Share
                              </Button>
                            </>
                          )}
                        </Box>

                        {/* Favorite Location Buttons */}
                        {ride.pickupAddress && (
                          <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                            <Button
                              size="small"
                              startIcon={isLocationFavorite(ride, true) ? <Favorite /> : <FavoriteBorder />}
                              onClick={() => handleToggleFavorite(ride, true)}
                              color={isLocationFavorite(ride, true) ? 'error' : 'default'}
                              sx={{ fontSize: '0.75rem' }}
                            >
                              {isLocationFavorite(ride, true) ? 'Saved' : 'Save Pickup'}
                            </Button>
                            {ride.dropoffAddress && (
                              <Button
                                size="small"
                                startIcon={isLocationFavorite(ride, false) ? <Favorite /> : <FavoriteBorder />}
                                onClick={() => handleToggleFavorite(ride, false)}
                                color={isLocationFavorite(ride, false) ? 'error' : 'default'}
                                sx={{ fontSize: '0.75rem' }}
                              >
                                {isLocationFavorite(ride, false) ? 'Saved' : 'Save Dropoff'}
                              </Button>
                            )}
                          </Box>
                        )}

                        {/* Rating Display */}
                        {ride.status === 'completed' && ride.driverId && user?.role === 'rider' && (
                          <RideRatingDisplay
                            rideId={ride.id}
                            ratedUserId={ride.driverId}
                            ratedUserName="Driver"
                            ratedUserRole="driver"
                            rideStatus={ride.status}
                          />
                        )}
                        {ride.status === 'completed' && ride.riderId && user?.role === 'driver' && (
                          <RideRatingDisplay
                            rideId={ride.id}
                            ratedUserId={ride.riderId}
                            ratedUserName="Rider"
                            ratedUserRole="rider"
                            rideStatus={ride.status}
                          />
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            {filteredRides().length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <History sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No completed rides
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Your completed rides will appear here.
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {filteredRides().map((ride) => (
                  <Grid item xs={12} key={ride.id}>
                    <Card
                      sx={{
                        border: '1px solid #1DB954',
                        background: 'linear-gradient(135deg, #ffffff 0%, #f0f8f4 100%)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          boxShadow: '0 4px 20px rgba(29, 185, 84, 0.2)',
                          transform: 'translateY(-2px)',
                        },
                      }}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                              Ride #{ride.id.slice(-8).toUpperCase()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(ride.createdAt)}
                            </Typography>
                          </Box>
                          <Chip
                            label="COMPLETED"
                            color="success"
                            size="small"
                            sx={{ fontWeight: 600 }}
                          />
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        <Grid container spacing={2}>
                          {ride.pickupAddress && (
                            <Grid item xs={12} sm={6}>
                              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <LocationOn sx={{ color: '#1DB954', mt: 0.5 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    Pickup
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {ride.pickupAddress}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}

                          {ride.dropoffAddress && (
                            <Grid item xs={12} sm={6}>
                              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <LocationOn sx={{ color: '#E50914', mt: 0.5 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    Dropoff
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {ride.dropoffAddress}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}
                        </Grid>

                        <Divider sx={{ my: 2 }} />

                        <Grid container spacing={2} sx={{ mb: 2 }}>
                          {ride.fare && (
                            <Grid item xs={6} sm={3}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <AttachMoney sx={{ color: '#ff9800', fontSize: 20 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                    Fare
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    ${Number(ride.fare).toFixed(2)}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}

                          {ride.distance && (
                            <Grid item xs={6} sm={3}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Route sx={{ color: '#2196F3', fontSize: 20 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                    Distance
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    {Number(ride.distance).toFixed(2)} km
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}

                          {ride.duration && (
                            <Grid item xs={6} sm={3}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <AccessTime sx={{ color: '#9c27b0', fontSize: 20 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                    Duration
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    {Math.round(Number(ride.duration) / 60)} min
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}
                        </Grid>

                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Visibility />}
                          onClick={() => navigate(`/ride/${ride.id}`)}
                          sx={{ mt: 1 }}
                        >
                          View Details
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            {filteredRides().length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <History sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No cancelled rides
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Your cancelled rides will appear here.
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={2}>
                {filteredRides().map((ride) => (
                  <Grid item xs={12} key={ride.id}>
                    <Card
                      sx={{
                        border: '1px solid #e0e0e0',
                        opacity: 0.7,
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          opacity: 1,
                          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                        },
                      }}
                    >
                      <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                              Ride #{ride.id.slice(-8).toUpperCase()}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(ride.createdAt)}
                            </Typography>
                          </Box>
                          <Chip
                            label="CANCELLED"
                            color="error"
                            size="small"
                            sx={{ fontWeight: 600 }}
                          />
                        </Box>

                        <Divider sx={{ my: 2 }} />

                        <Grid container spacing={2}>
                          {ride.pickupAddress && (
                            <Grid item xs={12} sm={6}>
                              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <LocationOn sx={{ color: '#9e9e9e', mt: 0.5 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    Pickup
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {ride.pickupAddress}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}

                          {ride.dropoffAddress && (
                            <Grid item xs={12} sm={6}>
                              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                                <LocationOn sx={{ color: '#9e9e9e', mt: 0.5 }} />
                                <Box>
                                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    Dropoff
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {ride.dropoffAddress}
                                  </Typography>
                                </Box>
                              </Box>
                            </Grid>
                          )}
                        </Grid>

                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<Visibility />}
                            onClick={() => navigate(`/ride/${ride.id}`)}
                          >
                            View Details
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </TabPanel>
        </Paper>
      </Container>
    </Box>
  );
};

