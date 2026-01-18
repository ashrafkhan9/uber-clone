import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  TextField,
  Rating,
  Avatar,
  Divider,
} from '@mui/material';
import { Star, Close } from '@mui/icons-material';
import { ratingsApi } from '../../services/api/ratings';
import { useAuth } from '../../context/AuthContext';

interface RatingModalProps {
  open: boolean;
  onClose: () => void;
  rideId: string;
  ratedUserId: string;
  ratedUserName: string;
  ratedUserRole: 'rider' | 'driver';
  onRatingSubmitted?: () => void;
}

export const RatingModal: React.FC<RatingModalProps> = ({
  open,
  onClose,
  rideId,
  ratedUserId,
  ratedUserName,
  ratedUserRole,
  onRatingSubmitted,
}) => {
  const { user } = useAuth();
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!user) return;

    setSubmitting(true);
    setError('');

    try {
      await ratingsApi.createRating(
        rideId,
        user.id,
        ratedUserId,
        rating,
        comment.trim() || undefined
      );
      
      if (onRatingSubmitted) {
        onRatingSubmitted();
      }
      
      // Reset form
      setRating(5);
      setComment('');
      onClose();
    } catch (err: any) {
      console.error('Rating submission error:', err);
      setError(err.response?.data?.error || 'Failed to submit rating. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      setRating(5);
      setComment('');
      setError('');
      onClose();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
        },
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Rate Your {ratedUserRole === 'driver' ? 'Driver' : 'Rider'}
          </Typography>
          <Button
            onClick={handleClose}
            disabled={submitting}
            sx={{ minWidth: 'auto', p: 1 }}
          >
            <Close />
          </Button>
        </Box>
      </DialogTitle>

      <Divider />

      <DialogContent>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Avatar
            sx={{
              width: 80,
              height: 80,
              mx: 'auto',
              mb: 2,
              bgcolor: 'primary.main',
              fontSize: '2rem',
            }}
          >
            {ratedUserName.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
            {ratedUserName}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            How was your experience with {ratedUserRole === 'driver' ? 'this driver' : 'this rider'}?
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
          <Rating
            value={rating}
            onChange={(_, newValue) => {
              if (newValue !== null) {
                setRating(newValue);
              }
            }}
            size="large"
            sx={{
              fontSize: '3rem',
              '& .MuiRating-iconFilled': {
                color: '#FFD700',
              },
              '& .MuiRating-iconHover': {
                color: '#FFD700',
              },
            }}
            icon={<Star fontSize="inherit" />}
            emptyIcon={<Star fontSize="inherit" style={{ opacity: 0.3 }} />}
          />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {rating === 5 && 'Excellent!'}
            {rating === 4 && 'Great!'}
            {rating === 3 && 'Good'}
            {rating === 2 && 'Fair'}
            {rating === 1 && 'Poor'}
          </Typography>
        </Box>

        <TextField
          fullWidth
          multiline
          rows={4}
          label="Add a comment (optional)"
          placeholder="Share your experience..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          sx={{ mb: 2 }}
        />

        {error && (
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              background: '#ffebee',
              border: '1px solid #ef5350',
            }}
          >
            <Typography variant="body2" color="error">
              {error}
            </Typography>
          </Box>
        )}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 3, pt: 2 }}>
        <Button
          onClick={handleClose}
          disabled={submitting}
          variant="outlined"
          sx={{ mr: 2 }}
        >
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={submitting || rating === 0}
          variant="contained"
          sx={{
            background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
            '&:hover': {
              background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
            },
          }}
        >
          {submitting ? 'Submitting...' : 'Submit Rating'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

