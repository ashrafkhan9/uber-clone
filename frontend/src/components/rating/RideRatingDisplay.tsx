import React, { useState, useEffect } from 'react';
import { Box, Typography, Rating, Button, Chip, Tooltip } from '@mui/material';
import { Star, RateReview } from '@mui/icons-material';
import { ratingsApi } from '../../services/api/ratings';
import { useAuth } from '../../context/AuthContext';
import { RatingModal } from './RatingModal';
import { useQuery } from '@tanstack/react-query';

interface RideRatingDisplayProps {
  rideId: string;
  ratedUserId: string;
  ratedUserName: string;
  ratedUserRole: 'rider' | 'driver';
  rideStatus: string;
  onRatingSubmitted?: () => void;
}

export const RideRatingDisplay: React.FC<RideRatingDisplayProps> = ({
  rideId,
  ratedUserId,
  ratedUserName,
  ratedUserRole,
  rideStatus,
  onRatingSubmitted,
}) => {
  const { user } = useAuth();
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);

  // Fetch ratings for this ride
  const { data: ratingsData, refetch } = useQuery({
    queryKey: ['ride-ratings', rideId],
    queryFn: () => ratingsApi.getRideRatings(rideId),
    enabled: !!rideId,
  });

  const ratings = ratingsData?.data || [];
  
  // Find the current user's rating
  useEffect(() => {
    if (user && ratings.length > 0) {
      const myRating = ratings.find((r) => r.raterId === user.id && r.ratedId === ratedUserId);
      if (myRating) {
        setUserRating(myRating.rating);
      }
    }
  }, [ratings, user, ratedUserId]);

  // Find average rating for the rated user
  const userRatings = ratings.filter((r) => r.ratedId === ratedUserId);
  const averageRating = userRatings.length > 0
    ? userRatings.reduce((sum, r) => sum + r.rating, 0) / userRatings.length
    : null;

  const hasRated = userRating !== null;
  const canRate = rideStatus === 'completed' && !hasRated && user && user.id !== ratedUserId;

  const handleRatingSubmitted = () => {
    setShowRatingModal(false);
    refetch();
    if (onRatingSubmitted) {
      onRatingSubmitted();
    }
  };

  if (rideStatus !== 'completed') {
    return null;
  }

  return (
    <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
          {ratedUserRole === 'driver' ? 'Driver' : 'Rider'} Rating
        </Typography>
        {averageRating !== null && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Rating
              value={averageRating}
              readOnly
              precision={0.1}
              size="small"
              sx={{
                '& .MuiRating-iconFilled': {
                  color: '#FFD700',
                },
              }}
            />
            <Typography variant="body2" color="text.secondary">
              ({averageRating.toFixed(1)})
            </Typography>
          </Box>
        )}
      </Box>

      {hasRated ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" color="text.secondary">
            You rated:
          </Typography>
          <Rating
            value={userRating}
            readOnly
            size="small"
            sx={{
              '& .MuiRating-iconFilled': {
                color: '#FFD700',
              },
            }}
          />
          <Chip
            label="Rated"
            size="small"
            color="success"
            sx={{ ml: 1, height: 20 }}
          />
        </Box>
      ) : canRate ? (
        <Button
          size="small"
          variant="outlined"
          startIcon={<RateReview />}
          onClick={() => setShowRatingModal(true)}
          sx={{ mt: 1 }}
        >
          Rate {ratedUserRole === 'driver' ? 'Driver' : 'Rider'}
        </Button>
      ) : null}

      {showRatingModal && (
        <RatingModal
          open={showRatingModal}
          onClose={() => setShowRatingModal(false)}
          rideId={rideId}
          ratedUserId={ratedUserId}
          ratedUserName={ratedUserName}
          ratedUserRole={ratedUserRole}
          onRatingSubmitted={handleRatingSubmitted}
        />
      )}
    </Box>
  );
};

