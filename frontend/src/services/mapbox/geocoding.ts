/**
 * Mapbox Geocoding API Service
 * Provides address search and autocomplete functionality
 */

export interface GeocodingResult {
  id: string;
  place_name: string;
  center: [number, number]; // [lng, lat]
  geometry: {
    type: string;
    coordinates: [number, number]; // [lng, lat]
  };
  properties?: {
    address?: string;
    category?: string;
  };
  context?: Array<{
    id: string;
    text: string;
    short_code?: string;
  }>;
}

export interface GeocodingResponse {
  type: string;
  query: string[];
  features: GeocodingResult[];
  attribution: string;
}

/**
 * Search for addresses using Mapbox Geocoding API
 */
export const searchAddresses = async (
  query: string,
  proximity?: { lat: number; lng: number },
  limit: number = 5
): Promise<GeocodingResult[]> => {
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

  if (!mapboxToken) {
    console.error('Mapbox token not found');
    return [];
  }

  if (!query || query.trim().length < 2) {
    return [];
  }

  try {
    let url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?` +
      `access_token=${mapboxToken}&` +
      `limit=${limit}&` +
      `types=address,poi,place`;

    // Add proximity bias if provided
    if (proximity) {
      url += `&proximity=${proximity.lng},${proximity.lat}`;
    }

    const response = await fetch(url);

    if (!response.ok) {
      const error = await response.json();
      console.error('Mapbox Geocoding API error:', error);
      return [];
    }

    const data: GeocodingResponse = await response.json();
    return data.features || [];
  } catch (error) {
    console.error('Error fetching geocoding results:', error);
    return [];
  }
};

/**
 * Reverse geocode: Get address from coordinates
 */
export const reverseGeocode = async (
  lat: number,
  lng: number
): Promise<GeocodingResult | null> => {
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

  if (!mapboxToken) {
    console.error('Mapbox token not found');
    return null;
  }

  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?` +
      `access_token=${mapboxToken}&` +
      `limit=1`;

    const response = await fetch(url);

    if (!response.ok) {
      const error = await response.json();
      console.error('Mapbox Reverse Geocoding API error:', error);
      return null;
    }

    const data: GeocodingResponse = await response.json();
    return data.features && data.features.length > 0 ? data.features[0] : null;
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    return null;
  }
};

