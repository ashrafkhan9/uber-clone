import React from 'react';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Divider,
  Button,
  Chip,
} from '@mui/material';
import {
  Receipt,
  LocationOn,
  AccessTime,
  AttachMoney,
  Route,
  Download,
  Share,
} from '@mui/icons-material';
import { Ride } from '../../types';
import { formatDistance, formatDuration, formatFare } from '../../utils/fareCalculator';

interface RideReceiptProps {
  ride: Ride;
  onClose?: () => void;
  onDownload?: () => void;
  onShare?: () => void;
}

export const RideReceipt: React.FC<RideReceiptProps> = ({
  ride,
  onClose,
  onDownload,
  onShare,
}) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Calculate fare breakdown
  const baseFare = 2.5;
  const perKmRate = 1.5;
  const perMinuteRate = 0.25;
  const distance = Number(ride.distance) || 0;
  const duration = Number(ride.duration) || 0; // in seconds
  const durationMinutes = Math.round(duration / 60);
  
  const distanceFare = distance * perKmRate;
  const timeFare = durationMinutes * perMinuteRate;
  const subtotal = baseFare + distanceFare + timeFare;
  const serviceFee = subtotal * 0.1; // 10% service fee
  const total = subtotal + serviceFee;

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
    } else {
      // Default: Print the receipt
      window.print();
    }
  };

  const handleShare = () => {
    if (onShare) {
      onShare();
    } else {
      // Default: Share via Web Share API
      if (navigator.share) {
        navigator.share({
          title: `Ride Receipt - ${ride.id}`,
          text: `Ride from ${ride.pickupAddress || 'Pickup'} to ${ride.dropoffAddress || 'Dropoff'}`,
        });
      }
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 4,
        borderRadius: 4,
        background: 'white',
        maxWidth: 600,
        mx: 'auto',
      }}
    >
      {/* Header */}
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Receipt sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
          Ride Receipt
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {formatDate(ride.createdAt)}
        </Typography>
        <Chip
          label={ride.status.toUpperCase()}
          color={ride.status === 'completed' ? 'success' : 'default'}
          sx={{ mt: 1 }}
        />
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Ride Details */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', alignItems: 'start', mb: 2 }}>
            <LocationOn sx={{ color: 'success.main', mr: 1, mt: 0.5 }} />
            <Box>
              <Typography variant="caption" color="text.secondary">
                PICKUP
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                {ride.pickupAddress || 'Pickup Location'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'start' }}>
            <LocationOn sx={{ color: 'error.main', mr: 1, mt: 0.5 }} />
            <Box>
              <Typography variant="caption" color="text.secondary">
                DROPOFF
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500 }}>
                {ride.dropoffAddress || 'Dropoff Location'}
              </Typography>
            </Box>
          </Box>
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />

      {/* Trip Summary */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Trip Summary
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Route sx={{ color: 'text.secondary', mr: 1, fontSize: 20 }} />
              <Typography variant="body2" color="text.secondary">
                Distance
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              {formatDistance(distance)}
            </Typography>
          </Grid>
          <Grid item xs={6}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <AccessTime sx={{ color: 'text.secondary', mr: 1, fontSize: 20 }} />
              <Typography variant="body2" color="text.secondary">
                Duration
              </Typography>
            </Box>
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              {formatDuration(duration)}
            </Typography>
          </Grid>
        </Grid>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Fare Breakdown */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
          Fare Breakdown
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2">Base Fare</Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            ${baseFare.toFixed(2)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2">
            Distance ({formatDistance(distance)})
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            ${distanceFare.toFixed(2)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2">
            Time ({formatDuration(duration)})
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            ${timeFare.toFixed(2)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2">Subtotal</Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            ${subtotal.toFixed(2)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2">Service Fee</Typography>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            ${serviceFee.toFixed(2)}
          </Typography>
        </Box>
        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Total
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.main' }}>
            {formatFare(Number(ride.fare) || total)}
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Ride ID */}
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Typography variant="caption" color="text.secondary">
          Ride ID
        </Typography>
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 500 }}>
          {ride.id}
        </Typography>
      </Box>

      {/* Actions */}
      <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
        <Button
          variant="outlined"
          startIcon={<Download />}
          onClick={handleDownload}
        >
          Download
        </Button>
        <Button
          variant="outlined"
          startIcon={<Share />}
          onClick={handleShare}
        >
          Share
        </Button>
        {onClose && (
          <Button variant="contained" onClick={onClose}>
            Close
          </Button>
        )}
      </Box>
    </Paper>
  );
};

