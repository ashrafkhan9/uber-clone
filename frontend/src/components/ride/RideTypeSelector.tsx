import React from 'react';
import { Box, Typography, Card, CardContent, Grid, Chip } from '@mui/material';
import { DirectionsCar, LocalTaxi, AirlineSeatReclineNormal, Luggage } from '@mui/icons-material';

export interface RideType {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  baseFare: number;
  perKmRate: number;
  capacity: number;
  estimatedTime: string;
}

export const RIDE_TYPES: RideType[] = [
  {
    id: 'uberx',
    name: 'UberX',
    description: 'Affordable, everyday rides',
    icon: <DirectionsCar />,
    baseFare: 2.5,
    perKmRate: 1.5,
    capacity: 4,
    estimatedTime: '5-10 min',
  },
  {
    id: 'uberxl',
    name: 'UberXL',
    description: 'Extra space for up to 6',
    icon: <AirlineSeatReclineNormal />,
    baseFare: 3.5,
    perKmRate: 2.0,
    capacity: 6,
    estimatedTime: '5-10 min',
  },
  {
    id: 'comfort',
    name: 'Comfort',
    description: 'Newer cars with extra legroom',
    icon: <LocalTaxi />,
    baseFare: 4.0,
    perKmRate: 2.5,
    capacity: 4,
    estimatedTime: '5-10 min',
  },
  {
    id: 'xl',
    name: 'XL',
    description: 'Larger vehicles for groups',
    icon: <Luggage />,
    baseFare: 5.0,
    perKmRate: 3.0,
    capacity: 6,
    estimatedTime: '7-12 min',
  },
];

interface RideTypeSelectorProps {
  selectedType: string;
  onSelectType: (typeId: string) => void;
}

export const RideTypeSelector: React.FC<RideTypeSelectorProps> = ({
  selectedType,
  onSelectType,
}) => {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
        Choose Your Ride
      </Typography>
      <Grid container spacing={2}>
        {RIDE_TYPES.map((type) => (
          <Grid item xs={6} sm={3} key={type.id}>
            <Card
              onClick={() => onSelectType(type.id)}
              sx={{
                cursor: 'pointer',
                border: selectedType === type.id ? '2px solid #1DB954' : '2px solid transparent',
                background: selectedType === type.id ? 'rgba(29, 185, 84, 0.05)' : 'white',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 8px 16px rgba(0, 0, 0, 0.1)',
                },
                height: '100%',
              }}
            >
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                  <Box
                    sx={{
                      color: selectedType === type.id ? '#1DB954' : 'text.secondary',
                      fontSize: 32,
                      mb: 1,
                    }}
                  >
                    {type.icon}
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1rem' }}>
                    {type.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                    {type.description}
                  </Typography>
                  <Chip
                    label={`${type.capacity} seats`}
                    size="small"
                    sx={{
                      mt: 0.5,
                      fontSize: '0.7rem',
                      height: 20,
                    }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

