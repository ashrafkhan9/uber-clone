import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Alert,
  Avatar,
  Grid,
  Card,
  CardContent,
  Divider,
  IconButton,
  Chip,
  CircularProgress,
} from '@mui/material';
import {
  Person,
  PhotoCamera,
  DirectionsCar,
  Description,
  Edit,
  Save,
  Cancel,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/api/auth';
import { driversApi } from '../../services/api/drivers';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loading } from '../../components/common/Loading';

export const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editingVehicle, setEditingVehicle] = useState(false);
  const [vehicleData, setVehicleData] = useState({
    licenseNumber: '',
    vehicleType: '',
    vehicleModel: '',
    vehiclePlate: '',
  });

  // Fetch driver profile if user is a driver
  const { data: driverProfile, isLoading: driverLoading } = useQuery({
    queryKey: ['driver', 'profile'],
    queryFn: () => driversApi.getDriverProfile(),
    enabled: user?.role === 'driver',
    retry: false,
  });

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      // Load profile picture from localStorage or user data
      const savedPicture = localStorage.getItem(`profile_picture_${user.id}`);
      if (savedPicture) {
        setProfilePicture(savedPicture);
      }
    }
  }, [user]);

  useEffect(() => {
    if (driverProfile?.data) {
      setVehicleData({
        licenseNumber: driverProfile.data.licenseNumber || '',
        vehicleType: driverProfile.data.vehicleType || '',
        vehicleModel: driverProfile.data.vehicleModel || '',
        vehiclePlate: driverProfile.data.vehiclePlate || '',
      });
    }
  }, [driverProfile]);

  const handleProfilePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setMessage({ type: 'error', text: 'Image size must be less than 5MB' });
        return;
      }
      if (!file.type.startsWith('image/')) {
        setMessage({ type: 'error', text: 'Please select an image file' });
        return;
      }
      setProfilePictureFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicture(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await authApi.updateProfile({ name, phone });
      if (response.success && response.data) {
        updateUser(response.data);
        
        // Save profile picture to localStorage (in production, upload to server)
        if (profilePicture && user?.id) {
          localStorage.setItem(`profile_picture_${user.id}`, profilePicture);
        }
        
        setMessage({ type: 'success', text: 'Profile updated successfully!' });
      } else {
        setMessage({ type: 'error', text: response.error || 'Failed to update profile' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to update profile' });
    } finally {
      setLoading(false);
    }
  };

  const updateVehicleMutation = useMutation({
    mutationFn: (data: typeof vehicleData) => driversApi.registerDriver(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driver', 'profile'] });
      setEditingVehicle(false);
      setMessage({ type: 'success', text: 'Vehicle information updated successfully!' });
    },
    onError: (err: any) => {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to update vehicle information' });
    },
  });

  const handleVehicleUpdate = () => {
    if (!vehicleData.licenseNumber || !vehicleData.vehicleType || !vehicleData.vehicleModel || !vehicleData.vehiclePlate) {
      setMessage({ type: 'error', text: 'Please fill in all vehicle fields' });
      return;
    }
    updateVehicleMutation.mutate(vehicleData);
  };

  if (!user) {
    return <Loading />;
  }

  if (driverLoading) {
    return <Loading />;
  }

  const hasDriverProfile = !!driverProfile?.data;

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Box sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 2, sm: 3, md: 4 }, pt: 4 }}>
        <Typography
          variant="h3"
          sx={{
            fontWeight: 700,
            mb: 3,
            background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Profile Settings
        </Typography>

        {message && (
          <Alert
            severity={message.type}
            sx={{ mb: 3 }}
            onClose={() => setMessage(null)}
          >
            {message.text}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Profile Picture & Basic Info */}
          <Grid item xs={12} md={4}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                background: 'white',
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                textAlign: 'center',
              }}
            >
              <Box sx={{ position: 'relative', display: 'inline-block', mb: 3 }}>
                <Avatar
                  src={profilePicture || undefined}
                  sx={{
                    width: { xs: 120, sm: 150 },
                    height: { xs: 120, sm: 150 },
                    mx: 'auto',
                    mb: 2,
                    bgcolor: 'primary.main',
                    fontSize: '3rem',
                  }}
                >
                  {user.name?.charAt(0).toUpperCase() || 'U'}
                </Avatar>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="profile-picture-upload"
                  type="file"
                  onChange={handleProfilePictureChange}
                />
                <label htmlFor="profile-picture-upload">
                  <IconButton
                    color="primary"
                    component="span"
                    sx={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      bgcolor: 'white',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                      '&:hover': {
                        bgcolor: 'grey.100',
                      },
                    }}
                  >
                    <PhotoCamera />
                  </IconButton>
                </label>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 1 }}>
                {user.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {user.email}
              </Typography>
              <Chip
                label={user.role === 'driver' ? 'Driver' : 'Rider'}
                color={user.role === 'driver' ? 'primary' : 'default'}
                sx={{ fontWeight: 600 }}
              />
            </Paper>
          </Grid>

          {/* Personal Information */}
          <Grid item xs={12} md={8}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                background: 'white',
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Person sx={{ fontSize: 28, color: 'primary.main', mr: 1 }} />
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Personal Information
                </Typography>
              </Box>

              <Box component="form" onSubmit={handleSubmit}>
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Email"
                      value={user.email}
                      disabled
                      helperText="Email cannot be changed"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Role"
                      value={user.role === 'driver' ? 'Driver' : 'Rider'}
                      disabled
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      disabled={loading}
                      sx={{
                        background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
                        },
                      }}
                      startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Save />}
                    >
                      {loading ? 'Updating...' : 'Update Profile'}
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </Paper>
          </Grid>

          {/* Vehicle Information (for drivers) */}
          {user.role === 'driver' && (
            <Grid item xs={12}>
              <Paper
                elevation={0}
                sx={{
                  p: 4,
                  background: 'white',
                  borderRadius: 4,
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <DirectionsCar sx={{ fontSize: 28, color: 'primary.main', mr: 1 }} />
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                      Vehicle Information
                    </Typography>
                  </Box>
                  {hasDriverProfile && !editingVehicle && (
                    <Button
                      startIcon={<Edit />}
                      onClick={() => setEditingVehicle(true)}
                      variant="outlined"
                    >
                      Edit
                    </Button>
                  )}
                </Box>

                {!hasDriverProfile ? (
                  <Alert severity="info" sx={{ mb: 3 }}>
                    You need to register your vehicle information to start accepting rides.
                    <Button
                      variant="contained"
                      sx={{ ml: 2 }}
                      onClick={() => window.location.href = '/driver/register'}
                    >
                      Register Vehicle
                    </Button>
                  </Alert>
                ) : (
                  <Grid container spacing={3}>
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        fullWidth
                        label="License Number"
                        value={vehicleData.licenseNumber}
                        onChange={(e) => setVehicleData({ ...vehicleData, licenseNumber: e.target.value })}
                        disabled={!editingVehicle}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        fullWidth
                        select
                        label="Vehicle Type"
                        value={vehicleData.vehicleType}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicleType: e.target.value })}
                        disabled={!editingVehicle}
                        SelectProps={{
                          native: true,
                        }}
                      >
                        <option value="">Select Type</option>
                        <option value="sedan">Sedan</option>
                        <option value="suv">SUV</option>
                        <option value="hatchback">Hatchback</option>
                        <option value="van">Van</option>
                        <option value="motorcycle">Motorcycle</option>
                        <option value="truck">Truck</option>
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        fullWidth
                        label="Vehicle Model"
                        value={vehicleData.vehicleModel}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehicleModel: e.target.value })}
                        disabled={!editingVehicle}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        fullWidth
                        label="License Plate"
                        value={vehicleData.vehiclePlate}
                        onChange={(e) => setVehicleData({ ...vehicleData, vehiclePlate: e.target.value.toUpperCase() })}
                        disabled={!editingVehicle}
                        inputProps={{ style: { textTransform: 'uppercase' } }}
                      />
                    </Grid>
                    {editingVehicle && (
                      <Grid item xs={12}>
                        <Box sx={{ display: 'flex', gap: 2 }}>
                          <Button
                            variant="contained"
                            onClick={handleVehicleUpdate}
                            disabled={updateVehicleMutation.isPending}
                            startIcon={updateVehicleMutation.isPending ? <CircularProgress size={20} /> : <Save />}
                            sx={{
                              background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                              '&:hover': {
                                background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
                              },
                            }}
                          >
                            Save Changes
                          </Button>
                          <Button
                            variant="outlined"
                            onClick={() => {
                              setEditingVehicle(false);
                              // Reset to original values
                              if (driverProfile?.data) {
                                setVehicleData({
                                  licenseNumber: driverProfile.data.licenseNumber || '',
                                  vehicleType: driverProfile.data.vehicleType || '',
                                  vehicleModel: driverProfile.data.vehicleModel || '',
                                  vehiclePlate: driverProfile.data.vehiclePlate || '',
                                });
                              }
                            }}
                            startIcon={<Cancel />}
                          >
                            Cancel
                          </Button>
                        </Box>
                      </Grid>
                    )}
                  </Grid>
                )}
              </Paper>
            </Grid>
          )}

          {/* Documents Section (for drivers) */}
          {user.role === 'driver' && hasDriverProfile && (
            <Grid item xs={12}>
              <Paper
                elevation={0}
                sx={{
                  p: 4,
                  background: 'white',
                  borderRadius: 4,
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                  <Description sx={{ fontSize: 28, color: 'primary.main', mr: 1 }} />
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    Documents
                  </Typography>
                </Box>

                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6} md={4}>
                    <Card
                      sx={{
                        border: '2px dashed #e0e0e0',
                        textAlign: 'center',
                        p: 3,
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        '&:hover': {
                          borderColor: 'primary.main',
                          bgcolor: 'grey.50',
                        },
                      }}
                    >
                      <input
                        accept="image/*,.pdf"
                        style={{ display: 'none' }}
                        id="license-upload"
                        type="file"
                      />
                      <label htmlFor="license-upload">
                        <Description sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                          Driver's License
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Upload your license document
                        </Typography>
                      </label>
                    </Card>
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <Card
                      sx={{
                        border: '2px dashed #e0e0e0',
                        textAlign: 'center',
                        p: 3,
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        '&:hover': {
                          borderColor: 'primary.main',
                          bgcolor: 'grey.50',
                        },
                      }}
                    >
                      <input
                        accept="image/*,.pdf"
                        style={{ display: 'none' }}
                        id="registration-upload"
                        type="file"
                      />
                      <label htmlFor="registration-upload">
                        <Description sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                          Vehicle Registration
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Upload vehicle registration
                        </Typography>
                      </label>
                    </Card>
                  </Grid>
                  <Grid item xs={12} sm={6} md={4}>
                    <Card
                      sx={{
                        border: '2px dashed #e0e0e0',
                        textAlign: 'center',
                        p: 3,
                        cursor: 'pointer',
                        transition: 'all 0.3s',
                        '&:hover': {
                          borderColor: 'primary.main',
                          bgcolor: 'grey.50',
                        },
                      }}
                    >
                      <input
                        accept="image/*,.pdf"
                        style={{ display: 'none' }}
                        id="insurance-upload"
                        type="file"
                      />
                      <label htmlFor="insurance-upload">
                        <Description sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                          Insurance
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Upload insurance document
                        </Typography>
                      </label>
                    </Card>
                  </Grid>
                </Grid>

                <Alert severity="info" sx={{ mt: 3 }}>
                  <Typography variant="body2">
                    <strong>Note:</strong> All documents will be reviewed for verification. 
                    Please ensure documents are clear and up-to-date.
                  </Typography>
                </Alert>
              </Paper>
            </Grid>
          )}
        </Grid>
      </Box>
    </Box>
  );
};
