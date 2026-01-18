import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  RadioGroup,
  FormControlLabel,
  Radio,
  TextField,
  Typography,
  Box,
} from '@mui/material';
import { Cancel } from '@mui/icons-material';

interface CancellationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  rideStatus?: string;
}

const CANCELLATION_REASONS = [
  { value: 'driver_too_far', label: 'Driver is too far away' },
  { value: 'change_of_plans', label: 'Change of plans' },
  { value: 'found_another_ride', label: 'Found another ride' },
  { value: 'driver_delayed', label: 'Driver is delayed' },
  { value: 'wrong_pickup', label: 'Wrong pickup location' },
  { value: 'other', label: 'Other reason' },
];

export const CancellationDialog: React.FC<CancellationDialogProps> = ({
  open,
  onClose,
  onConfirm,
  rideStatus,
}) => {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    if (!selectedReason) {
      setError('Please select a cancellation reason');
      return;
    }

    if (selectedReason === 'other' && !customReason.trim()) {
      setError('Please provide a reason');
      return;
    }

    const reason = selectedReason === 'other' ? customReason : selectedReason;
    onConfirm(reason);
    // Reset form
    setSelectedReason('');
    setCustomReason('');
    setError('');
  };

  const handleClose = () => {
    setSelectedReason('');
    setCustomReason('');
    setError('');
    onClose();
  };

  const showWarning = rideStatus === 'accepted';

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Cancel sx={{ color: 'error.main' }} />
          <Typography variant="h6">Cancel Ride</Typography>
        </Box>
      </DialogTitle>
      <DialogContent>
        {showWarning && (
          <Box
            sx={{
              p: 2,
              mb: 2,
              borderRadius: 2,
              bgcolor: 'warning.light',
              border: '1px solid',
              borderColor: 'warning.main',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              ⚠️ Warning: Your driver has already accepted this ride. Cancelling may result in a cancellation fee.
            </Typography>
          </Box>
        )}

        <Typography variant="body1" sx={{ mb: 2 }}>
          Please let us know why you're cancelling this ride:
        </Typography>

        <RadioGroup
          value={selectedReason}
          onChange={(e) => {
            setSelectedReason(e.target.value);
            setError('');
          }}
        >
          {CANCELLATION_REASONS.map((reason) => (
            <FormControlLabel
              key={reason.value}
              value={reason.value}
              control={<Radio />}
              label={reason.label}
            />
          ))}
        </RadioGroup>

        {selectedReason === 'other' && (
          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="Please provide a reason..."
            value={customReason}
            onChange={(e) => {
              setCustomReason(e.target.value);
              setError('');
            }}
            sx={{ mt: 2 }}
            error={!!error}
            helperText={error}
          />
        )}

        {error && selectedReason !== 'other' && (
          <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
            {error}
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Keep Ride</Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          disabled={!selectedReason || (selectedReason === 'other' && !customReason.trim())}
        >
          Cancel Ride
        </Button>
      </DialogActions>
    </Dialog>
  );
};

