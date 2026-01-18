import React, { useState, useEffect, useRef } from 'react';
import { MapView } from './MapView';
import { Box, TextField, Paper, Typography, Button, InputAdornment, Chip, useMediaQuery, useTheme, Autocomplete, ListItem, ListItemText, CircularProgress } from '@mui/material';
import { LocationOn, MyLocation, Search } from '@mui/icons-material';
import { Location } from '../../types';
import { searchAddresses, reverseGeocode, GeocodingResult } from '../../services/mapbox/geocoding';

interface LocationPickerProps {
  label: string;
  value?: Location;
  onChange: (location: Location) => void;
  height?: string | number | { xs?: string | number; sm?: string | number; md?: string | number };
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  label,
  value,
  onChange,
  height = '300px',
}) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const isSm = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
  // Normalize height prop to string - handle responsive object
  const getHeightValue = () => {
    if (typeof height === 'object') {
      if (isXs) {
        const val = height.xs || 250;
        return typeof val === 'string' && val.includes('px') ? val : `${val}px`;
      }
      if (isSm) {
        const val = height.sm || 280;
        return typeof val === 'string' && val.includes('px') ? val : `${val}px`;
      }
      const val = height.md || 300;
      return typeof val === 'string' && val.includes('px') ? val : `${val}px`;
    }
    if (typeof height === 'number') {
      return `${height}px`;
    }
    // If it's already a string, check if it has 'px' - if not, add it
    if (typeof height === 'string') {
      return height.includes('px') ? height : `${height}px`;
    }
    return height;
  };
  
  const heightValue = getHeightValue();
  const [center, setCenter] = useState<{ lat: number; lng: number }>({ lat: 31.4526, lng: 74.4430 }); // Default: Lahore, Pakistan
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(value || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync value prop with internal state
  useEffect(() => {
    if (value) {
      setSelectedLocation(value);
    }
  }, [value]);

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setCenter({ lat: latitude, lng: longitude });
          if (!selectedLocation) {
            const location: Location = { latitude, longitude };
            setSelectedLocation(location);
            onChange(location);
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          // Use default location (NYC)
        }
      );
    }
  }, []);

  const handleMapClick = async (lat: number, lng: number) => {
    // Reverse geocode to get address
    const result = await reverseGeocode(lat, lng);
    const location: Location = {
      latitude: lat,
      longitude: lng,
      address: result?.place_name || '',
    };
    setSelectedLocation(location);
    setSearchQuery(result?.place_name || '');
    onChange(location);
  };

  // Handle address search with debouncing
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      const results = await searchAddresses(searchQuery, {
        lat: center.lat,
        lng: center.lng,
      });
      setSearchResults(results);
      setIsSearching(false);
    }, 300); // Debounce for 300ms

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, center]);

  const handleAddressSelect = (result: GeocodingResult | null) => {
    if (!result) return;

    const location: Location = {
      latitude: result.center[1], // Mapbox returns [lng, lat]
      longitude: result.center[0],
      address: result.place_name,
    };
    setSelectedLocation(location);
    setSearchQuery(result.place_name);
    setSearchResults([]);
    setCenter({ lat: location.latitude, lng: location.longitude });
    onChange(location);
  };

  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <LocationOn sx={{ color: 'primary.main', mr: 1, fontSize: 28 }} />
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          {label}
        </Typography>
        {selectedLocation && (
          <Chip
            label="Selected"
            color="success"
            size="small"
            sx={{ ml: 2, fontWeight: 500 }}
          />
        )}
      </Box>
      <Paper 
        elevation={0}
        sx={{ 
          mb: 2,
          borderRadius: 3,
          overflow: 'hidden',
          border: selectedLocation ? '2px solid #1DB954' : '2px solid #e0e0e0',
          transition: 'all 0.3s ease',
          position: 'relative',
        }}
      >
        <MapView
          center={center}
          zoom={13}
          markers={
            selectedLocation
              ? [
                  {
                    position: [selectedLocation.latitude, selectedLocation.longitude] as [number, number],
                    title: label,
                    type: 'default' as const,
                    color: 'green',
                  },
                ]
              : []
          }
          onLocationSelect={handleMapClick}
          height={heightValue}
        />
        {/* Debug indicator - remove in production */}
        {process.env.NODE_ENV === 'development' && (
          <div style={{
            position: 'absolute',
            top: 5,
            right: 5,
            backgroundColor: 'rgba(0,0,0,0.7)',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '4px',
            fontSize: '10px',
            zIndex: 1000,
          }}>
            Map: {heightValue}
          </div>
        )}
      </Paper>
      <Autocomplete
        freeSolo
        options={searchResults}
        getOptionLabel={(option) => {
          if (typeof option === 'string') return option;
          return option.place_name;
        }}
        loading={isSearching}
        inputValue={searchQuery}
        onInputChange={(_, newValue) => setSearchQuery(newValue)}
        onChange={(_, newValue) => {
          if (newValue && typeof newValue !== 'string') {
            handleAddressSelect(newValue);
          }
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            fullWidth
            label="Search address"
            placeholder="Type to search addresses or click on map"
            InputProps={{
              ...params.InputProps,
              startAdornment: (
                <>
                  <InputAdornment position="start">
                    <Search sx={{ color: 'text.secondary' }} />
                  </InputAdornment>
                  {params.InputProps.startAdornment}
                </>
              ),
              endAdornment: (
                <>
                  {isSearching ? <CircularProgress color="inherit" size={20} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                backgroundColor: '#f8f9fa',
                '&:hover': {
                  backgroundColor: '#f0f0f0',
                },
                '&.Mui-focused': {
                  backgroundColor: 'white',
                },
              },
            }}
          />
        )}
        renderOption={(props, option) => (
          <ListItem {...props} key={option.id}>
            <LocationOn sx={{ mr: 1, color: 'primary.main' }} />
            <ListItemText primary={option.place_name} />
          </ListItem>
        )}
        sx={{ mb: 2 }}
      />
      {selectedLocation && (
        <Box 
          sx={{ 
            mt: 1.5, 
            p: 1.5,
            borderRadius: 2,
            background: 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%)',
            border: '1px solid #1DB954',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 500, color: '#2e7d32', display: 'block' }}>
            📍 Selected Location
          </Typography>
          <Typography variant="caption" sx={{ color: '#2e7d32' }}>
            {selectedLocation.latitude.toFixed(6)}, {selectedLocation.longitude.toFixed(6)}
          </Typography>
        </Box>
      )}
    </Box>
  );
};

