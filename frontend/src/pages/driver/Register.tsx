import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Alert,
  MenuItem,
  Grid,
} from '@mui/material';
import { useAuth } from '../../context/AuthContext';
import { driversApi } from '../../services/api/drivers';
import { useMutation } from '@tanstack/react-query';

export const DriverRegister: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    licenseNumber: '',
    vehicleType: '',
    vehicleModel: '',
    vehiclePlate: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const registerMutation = useMutation({
    mutationFn: (data: typeof formData) => driversApi.registerDriver(data),
    onSuccess: () => {
      setSuccess('Driver profile registered successfully! Redirecting to dashboard...');
      setTimeout(() => {
        navigate('/driver/dashboard');
      }, 2000);
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to register driver profile');
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validation
    if (!formData.licenseNumber || !formData.vehicleType || !formData.vehicleModel || !formData.vehiclePlate) {
      setError('Please fill in all fields');
      return;
    }

    registerMutation.mutate(formData);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Register as Driver
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Complete your driver profile to start accepting rides
      </Typography>

      <Paper elevation={3} sx={{ p: 4, mt: 3, maxWidth: 600 }}>
        <form onSubmit={handleSubmit}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}

          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="License Number"
                name="licenseNumber"
                value={formData.licenseNumber}
                onChange={handleChange}
                required
                placeholder="Enter your driver's license number"
                helperText="Your valid driver's license number"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                select
                label="Vehicle Type"
                name="vehicleType"
                value={formData.vehicleType}
                onChange={handleChange}
                required
                helperText="Select your vehicle type"
              >
                <MenuItem value="sedan">Sedan</MenuItem>
                <MenuItem value="suv">SUV</MenuItem>
                <MenuItem value="hatchback">Hatchback</MenuItem>
                <MenuItem value="van">Van</MenuItem>
                <MenuItem value="motorcycle">Motorcycle</MenuItem>
                <MenuItem value="truck">Truck</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Vehicle Model"
                name="vehicleModel"
                value={formData.vehicleModel}
                onChange={handleChange}
                required
                placeholder="e.g., Toyota Camry 2020"
                helperText="Make and model of your vehicle"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="License Plate Number"
                name="vehiclePlate"
                value={formData.vehiclePlate}
                onChange={handleChange}
                required
                placeholder="ABC-1234"
                helperText="Your vehicle's license plate number"
                inputProps={{ style: { textTransform: 'uppercase' } }}
              />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={registerMutation.isPending}
                  size="large"
                >
                  {registerMutation.isPending ? 'Registering...' : 'Register Driver Profile'}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/driver/dashboard')}
                  disabled={registerMutation.isPending}
                >
                  Cancel
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Paper>

      <Paper elevation={1} sx={{ p: 2, mt: 3, maxWidth: 600, bgcolor: 'grey.50' }}>
        <Typography variant="body2" color="text.secondary">
          <strong>Note:</strong> Your driver profile will be reviewed and verified before you can start accepting rides.
        </Typography>
      </Paper>
    </Box>
  );
};

