import React from 'react';
import { Box, Typography, Stepper, Step, StepLabel, StepContent, Chip } from '@mui/material';
import {
  AccessTime,
  CheckCircle,
  Cancel,
  DirectionsCar,
  LocationOn,
} from '@mui/icons-material';
import { Ride } from '../../types';

interface RideTimelineProps {
  ride: Ride;
}

const getStatusSteps = (status: string) => {
  const allSteps = [
    { key: 'pending', label: 'Ride Requested', icon: <AccessTime /> },
    { key: 'accepted', label: 'Driver Accepted', icon: <CheckCircle /> },
    { key: 'in-progress', label: 'Ride Started', icon: <DirectionsCar /> },
    { key: 'completed', label: 'Ride Completed', icon: <LocationOn /> },
  ];

  const statusIndex = allSteps.findIndex((step) => step.key === status);
  const activeStep = statusIndex >= 0 ? statusIndex : 0;

  return { allSteps, activeStep };
};

export const RideTimeline: React.FC<RideTimelineProps> = ({ ride }) => {
  const { allSteps, activeStep } = getStatusSteps(ride.status);
  const isCancelled = ride.status === 'cancelled';

  const getStepStatus = (stepIndex: number) => {
    if (isCancelled && stepIndex === 0) {
      return 'error';
    }
    if (stepIndex < activeStep) {
      return 'completed';
    }
    if (stepIndex === activeStep) {
      return 'active';
    }
    return 'pending';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
        Ride Timeline
      </Typography>
      <Stepper activeStep={activeStep} orientation="vertical">
        {allSteps.map((step, index) => {
          const stepStatus = getStepStatus(index);
          const isCompleted = stepStatus === 'completed';
          const isActive = stepStatus === 'active';
          const isError = stepStatus === 'error';

          return (
            <Step key={step.key} completed={isCompleted} active={isActive}>
              <StepLabel
                error={isError}
                StepIconComponent={() => (
                  <Box
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: isError
                        ? 'error.main'
                        : isCompleted
                        ? 'success.main'
                        : isActive
                        ? 'primary.main'
                        : 'grey.300',
                      color: 'white',
                    }}
                  >
                    {isError ? <Cancel /> : step.icon}
                  </Box>
                )}
              >
                <Typography variant="body1" sx={{ fontWeight: isActive ? 600 : 400 }}>
                  {step.label}
                </Typography>
              </StepLabel>
              <StepContent>
                <Typography variant="body2" color="text.secondary">
                  {step.key === 'pending' && `Requested at ${formatDate(ride.createdAt)}`}
                  {step.key === 'accepted' && ride.driverId && 'Driver is on the way'}
                  {step.key === 'in-progress' && 'Ride in progress'}
                  {step.key === 'completed' && `Completed at ${formatDate(ride.updatedAt || ride.createdAt)}`}
                </Typography>
                {isActive && (
                  <Chip
                    label="Current Status"
                    color="primary"
                    size="small"
                    sx={{ mt: 1 }}
                  />
                )}
              </StepContent>
            </Step>
          );
        })}
      </Stepper>
      {isCancelled && (
        <Box sx={{ mt: 2, p: 2, bgcolor: 'error.light', borderRadius: 2 }}>
          <Typography variant="body2" color="error.main" sx={{ fontWeight: 500 }}>
            Ride was cancelled
          </Typography>
        </Box>
      )}
    </Box>
  );
};

