/**
 * Fare Calculator Utility
 * Matches the backend fare calculation logic
 */

export interface FareEstimate {
  baseFare: number;
  distanceFare: number;
  totalFare: number;
  distance: number; // in km
  duration: number; // in minutes
}

/**
 * Calculate fare based on distance
 * Matches backend logic: baseFare + (distance * perKmRate)
 */
export const calculateFare = (distance: number): FareEstimate => {
  const baseFare = 2.5;
  const perKmRate = 1.5;
  
  const distanceFare = distance * perKmRate;
  const totalFare = baseFare + distanceFare;
  
  return {
    baseFare,
    distanceFare,
    totalFare: Math.round(totalFare * 100) / 100, // Round to 2 decimal places
    distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
    duration: 0, // Will be set from route info
  };
};

/**
 * Calculate fare from route info (distance and duration) with ride type
 */
export const calculateFareFromRoute = (
  distanceKm: number,
  durationMinutes: number,
  baseFare: number = 2.5,
  perKmRate: number = 1.5
): FareEstimate => {
  const estimate = calculateFare(distanceKm, baseFare, perKmRate);
  estimate.duration = Math.round(durationMinutes);
  return estimate;
};

/**
 * Format fare for display
 */
export const formatFare = (fare: number): string => {
  return `$${fare.toFixed(2)}`;
};

/**
 * Format distance for display
 */
export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  }
  return `${distanceKm.toFixed(1)} km`;
};

/**
 * Format duration for display
 */
export const formatDuration = (durationMinutes: number): string => {
  if (durationMinutes < 60) {
    return `${durationMinutes} min`;
  }
  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;
  return minutes > 0 ? `${hours}h ${minutes}min` : `${hours}h`;
};

