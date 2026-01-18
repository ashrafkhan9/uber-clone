import React from 'react';
import { Box, Typography, Avatar, Chip, Paper } from '@mui/material';
import { Person, DirectionsCar, Star } from '@mui/icons-material';

interface DriverDetailsProps {
  driver?: {
    id: string;
    name?: string;
    email?: string;
    phone?: string;
    profilePictureUrl?: string;
    vehicle?: {
      make?: string;
      model?: string;
      year?: number;
      color?: string;
      licensePlate?: string;
    };
    averageRating?: number;
    totalRatings?: number;
  };
}

export const DriverDetails: React.FC<DriverDetailsProps> = ({ driver }) => {
  if (!driver) {
    return null;
  }

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: 3,
        background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
        border: '1px solid #dee2e6',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
        <Avatar
          src={driver.profilePictureUrl}
          sx={{
            width: 64,
            height: 64,
            bgcolor: 'primary.main',
            fontSize: '1.5rem',
          }}
        >
          {driver.name?.charAt(0).toUpperCase() || 'D'}
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
            {driver.name || 'Driver'}
          </Typography>
          {driver.averageRating !== undefined && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Star sx={{ fontSize: 16, color: 'warning.main' }} />
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {driver.averageRating.toFixed(1)}
              </Typography>
              {driver.totalRatings !== undefined && (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                  ({driver.totalRatings} {driver.totalRatings === 1 ? 'rating' : 'ratings'})
                </Typography>
              )}
            </Box>
          )}
        </Box>
      </Box>

      {driver.vehicle && (
        <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #dee2e6' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <DirectionsCar sx={{ color: 'text.secondary', fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              Vehicle Details
            </Typography>
          </Box>
          <Box sx={{ pl: 3 }}>
            {driver.vehicle.make && driver.vehicle.model && (
              <Typography variant="body2" sx={{ mb: 0.5 }}>
                {driver.vehicle.year && `${driver.vehicle.year} `}
                {driver.vehicle.make} {driver.vehicle.model}
              </Typography>
            )}
            {driver.vehicle.color && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                Color: {driver.vehicle.color}
              </Typography>
            )}
            {driver.vehicle.licensePlate && (
              <Chip
                label={`License: ${driver.vehicle.licensePlate}`}
                size="small"
                sx={{ mt: 0.5 }}
              />
            )}
          </Box>
        </Box>
      )}
    </Paper>
  );
};

