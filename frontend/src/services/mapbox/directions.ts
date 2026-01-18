/**
 * Mapbox Directions API Service
 * Fetches actual driving routes between two points
 */

export interface RouteResponse {
  routes: Array<{
    geometry: {
      coordinates: [number, number][]; // [lng, lat]
    };
    distance: number; // in meters
    duration: number; // in seconds
    legs: Array<{
      distance: number;
      duration: number;
      steps: any[];
    }>;
  }>;
  waypoints: Array<{
    location: [number, number];
    name: string;
  }>;
}

export interface RouteOptions {
  profile?: 'driving' | 'walking' | 'cycling';
  alternatives?: boolean;
  geometries?: 'geojson' | 'polyline' | 'polyline6';
  overview?: 'full' | 'simplified' | 'false';
}

/**
 * Get driving route between two points using Mapbox Directions API
 */
export const getDirections = async (
  from: [number, number], // [lat, lng]
  to: [number, number], // [lat, lng]
  options: RouteOptions = {}
): Promise<RouteResponse | null> => {
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

  if (!mapboxToken) {
    console.error('Mapbox token not found');
    return null;
  }

  const {
    profile = 'driving',
    alternatives = false,
    geometries = 'geojson',
    overview = 'full',
  } = options;

  try {
    // Mapbox Directions API expects coordinates as [lng, lat]
    const coordinates = `${from[1]},${from[0]};${to[1]},${to[0]}`;
    const url = `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordinates}?` +
      `geometries=${geometries}&` +
      `overview=${overview}&` +
      `alternatives=${alternatives}&` +
      `access_token=${mapboxToken}`;

    const response = await fetch(url);

    if (!response.ok) {
      const error = await response.json();
      console.error('Mapbox Directions API error:', error);
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching directions:', error);
    return null;
  }
};

/**
 * Convert Mapbox Directions response to GeoJSON for map display
 */
export const directionsToGeoJSON = (directions: RouteResponse | null): any => {
  if (!directions || !directions.routes || directions.routes.length === 0) {
    return null;
  }

  const route = directions.routes[0]; // Use first route

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: route.geometry.coordinates,
        },
        properties: {
          distance: route.distance,
          duration: route.duration,
        },
      },
    ],
  };
};

/**
 * Get route distance and duration in human-readable format
 */
export const getRouteInfo = (directions: RouteResponse | null): {
  distance: number; // in km
  duration: number; // in minutes
} | null => {
  if (!directions || !directions.routes || directions.routes.length === 0) {
    return null;
  }

  const route = directions.routes[0];
  return {
    distance: route.distance / 1000, // Convert meters to km
    duration: Math.round(route.duration / 60), // Convert seconds to minutes
  };
};

