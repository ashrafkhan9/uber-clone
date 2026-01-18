import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import Map, { Marker, MapRef, Source, Layer } from 'react-map-gl';
import { useMediaQuery, useTheme } from '@mui/material';
import { getDirections, directionsToGeoJSON, getRouteInfo } from '../../services/mapbox/directions';

interface MapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  markers?: Array<{
    position: [number, number];
    title?: string;
    color?: string;
    type?: 'pickup' | 'dropoff' | 'driver' | 'default';
    animated?: boolean;
  }>;
  route?: {
    from: [number, number];
    to: [number, number];
    showInfo?: boolean; // Show route distance and duration
  };
  onLocationSelect?: (lat: number, lng: number) => void;
  onRouteCalculated?: (distance: number, duration: number) => void; // Callback with route info
  height?: string | number | { xs?: string | number; sm?: string | number; md?: string | number };
}

export const MapView: React.FC<MapViewProps> = ({
  center,
  zoom = 13,
  markers = [],
  route,
  onLocationSelect,
  onRouteCalculated,
  height = '400px',
}) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const isSm = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
  // Normalize height prop to string - handle responsive object
  const getHeightValue = () => {
    if (typeof height === 'object') {
      if (isXs) {
        const val = height.xs || 350;
        return typeof val === 'string' && val.includes('px') ? val : `${val}px`;
      }
      if (isSm) {
        const val = height.sm || 400;
        return typeof val === 'string' && val.includes('px') ? val : `${val}px`;
      }
      const val = height.md || 450;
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
  
  const mapRef = useRef<MapRef>(null);
  const [viewState, setViewState] = useState({
    longitude: center.lng,
    latitude: center.lat,
    zoom: zoom,
  });
  const [routeGeoJson, setRouteGeoJson] = useState<any>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const routeFetchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Get Mapbox token from environment variable
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN || '';

  // Log token status for debugging
  useEffect(() => {
    console.log('MapView Debug:', {
      hasToken: !!mapboxToken,
      tokenLength: mapboxToken.length,
      heightValue,
      center,
    });
  }, [mapboxToken, heightValue, center]);

  // Update view when center changes
  useEffect(() => {
    setViewState((prev) => ({
      ...prev,
      longitude: center.lng,
      latitude: center.lat,
    }));
  }, [center.lat, center.lng]);

  // Fetch actual route from Mapbox Directions API
  useEffect(() => {
    // Clear any pending route fetch
    if (routeFetchTimeoutRef.current) {
      clearTimeout(routeFetchTimeoutRef.current);
    }

    if (route && mapboxToken) {
      // Debounce route fetching to avoid excessive API calls when driver location updates
      routeFetchTimeoutRef.current = setTimeout(() => {
        setRouteLoading(true);
        
        // Fetch actual driving route
        getDirections(
          [route.from[0], route.from[1]], // [lat, lng]
          [route.to[0], route.to[1]], // [lat, lng]
          {
            profile: 'driving',
            geometries: 'geojson',
            overview: 'full',
          }
        )
          .then((directions) => {
            if (directions) {
              const geoJson = directionsToGeoJSON(directions);
              setRouteGeoJson(geoJson);
              
              // Extract route info and call callback
              const routeInfo = getRouteInfo(directions);
              if (routeInfo && onRouteCalculated) {
                onRouteCalculated(routeInfo.distance, routeInfo.duration);
              }
            } else {
              // Fallback to straight line if API fails
              const routeLine = {
                type: 'Feature',
                geometry: {
                  type: 'LineString',
                  coordinates: [
                    [route.from[1], route.from[0]], // [lng, lat]
                    [route.to[1], route.to[0]],
                  ],
                },
              };
              setRouteGeoJson({
                type: 'FeatureCollection',
                features: [routeLine],
              });
            }
          })
          .catch((error) => {
            console.error('Error fetching route:', error);
            // Fallback to straight line
            const routeLine = {
              type: 'Feature',
              geometry: {
                type: 'LineString',
                coordinates: [
                  [route.from[1], route.from[0]], // [lng, lat]
                  [route.to[1], route.to[0]],
                ],
              },
            };
            setRouteGeoJson({
              type: 'FeatureCollection',
              features: [routeLine],
            });
          })
          .finally(() => {
            setRouteLoading(false);
          });
      }, 500); // Debounce for 500ms
    } else {
      setRouteGeoJson(null);
    }

    // Cleanup
    return () => {
      if (routeFetchTimeoutRef.current) {
        clearTimeout(routeFetchTimeoutRef.current);
      }
    };
  }, [route, mapboxToken, onRouteCalculated]);

  const handleMapClick = useCallback(
    (event: any) => {
      if (onLocationSelect) {
        const { lng, lat } = event.lngLat;
        console.log('Map clicked:', lat, lng);
        onLocationSelect(lat, lng);
      }
    },
    [onLocationSelect]
  );

  // Get marker style based on type
  const getMarkerStyle = (marker: { type?: string; color?: string; animated?: boolean }) => {
    const type = marker.type || 'default';
    const isAnimated = marker.animated || false;

    const styles: Record<string, any> = {
      pickup: {
        backgroundColor: '#1DB954',
        borderColor: '#ffffff',
        size: 40,
        icon: '📍',
        pulse: false,
        shadow: true,
      },
      dropoff: {
        backgroundColor: '#E50914',
        borderColor: '#ffffff',
        size: 40,
        icon: '🎯',
        pulse: false,
        shadow: true,
      },
      driver: {
        backgroundColor: '#2196F3',
        borderColor: '#ffffff',
        size: 50,
        icon: '🚗',
        pulse: true,
        shadow: true,
      },
      default: {
        backgroundColor: marker.color === 'green' ? '#4CAF50' : 
                         marker.color === 'red' ? '#F44336' :
                         marker.color === 'blue' ? '#2196F3' :
                         marker.color === 'yellow' ? '#FFC107' :
                         marker.color === 'orange' ? '#FF9800' : '#2196F3',
        borderColor: '#ffffff',
        size: 30,
        icon: '📍',
        pulse: false,
        shadow: true,
      },
    };

    const style = styles[type] || styles.default;
    if (isAnimated) {
      style.pulse = true;
    }
    return style;
  };

  if (!mapboxToken) {
    return (
      <div style={{ height: heightValue, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5', borderRadius: '8px' }}>
        <div style={{ textAlign: 'center', padding: '20px' }}>
          <p style={{ color: '#d32f2f', marginBottom: '10px' }}>Mapbox token required</p>
          <p style={{ color: '#666', fontSize: '14px' }}>
            Please add VITE_MAPBOX_TOKEN to your .env file
          </p>
        </div>
      </div>
    );
  }

  // Debug logging
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('MapView render:', {
        mapboxToken: mapboxToken ? 'Present' : 'Missing',
        heightValue,
        center,
        zoom,
        markersCount: markers.length,
      });
    }
  }, [mapboxToken, heightValue, center, zoom, markers.length]);

  // Ensure heightValue is valid - remove any double 'px' if present
  const finalHeight = heightValue 
    ? (heightValue.toString().replace(/pxpx/g, 'px') || '400px')
    : '400px';
  
  // Debug: Check if container would be visible
  if (process.env.NODE_ENV === 'development') {
    console.log('MapView rendering with:', {
      finalHeight,
      mapboxToken: mapboxToken ? `Present (${mapboxToken.substring(0, 10)}...)` : 'Missing',
      center,
    });
  }
  
  return (
    <div 
      style={{ 
        height: finalHeight, 
        width: '100%', 
        position: 'relative', 
        borderRadius: '8px', 
        overflow: 'hidden',
        minHeight: finalHeight,
        backgroundColor: '#f0f0f0', // Fallback background while map loads
      }}
      data-testid="map-container"
    >
      {mapboxToken ? (
        <Map
          ref={mapRef}
          {...viewState}
          onMove={(evt) => setViewState(evt.viewState)}
          onClick={handleMapClick}
          onLoad={() => {
            console.log('✅ Map loaded successfully');
            setMapLoaded(true);
            setMapError(null);
            // Force resize to ensure map renders correctly
            if (mapRef.current) {
              setTimeout(() => {
                const map = mapRef.current?.getMap();
                if (map) {
                  map.resize();
                  console.log('Map resized');
                }
              }, 100);
            }
          }}
          style={{ 
            width: '100%', 
            height: '100%',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
          mapStyle="mapbox://styles/mapbox/streets-v12"
          mapboxAccessToken={mapboxToken}
          attributionControl={true}
          interactive={true}
          doubleClickZoom={true}
          scrollZoom={true}
          dragPan={true}
          dragRotate={false}
          touchZoom={true}
          touchRotate={false}
        >
        {/* Route Line */}
        {routeGeoJson && (
          <Source id="route" type="geojson" data={routeGeoJson}>
            {/* Route outline for better visibility */}
            <Layer
              id="route-outline"
              type="line"
              layout={{
                'line-join': 'round',
                'line-cap': 'round',
              }}
              paint={{
                'line-color': '#000000',
                'line-width': 6,
                'line-opacity': 0.3,
              }}
            />
            {/* Main route line */}
            <Layer
              id="route-line"
              type="line"
              layout={{
                'line-join': 'round',
                'line-cap': 'round',
              }}
              paint={{
                'line-color': '#FF6B00',
                'line-width': 5,
                'line-opacity': 0.9,
              }}
            />
          </Source>
        )}
        
        {/* Route loading indicator */}
        {routeLoading && (
          <div
            style={{
              position: 'absolute',
              top: '10px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              color: '#fff',
              padding: '10px 18px',
              borderRadius: '24px',
              fontSize: '13px',
              fontWeight: 500,
              zIndex: 1000,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            <div
              style={{
                width: '14px',
                height: '14px',
                border: '2px solid #fff',
                borderTop: '2px solid transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }}
            />
            Calculating route...
          </div>
        )}
        
        {/* Route info display */}
        {routeGeoJson && route?.showInfo && routeGeoJson.features?.[0]?.properties && (
          <div
            style={{
              position: 'absolute',
              bottom: '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              padding: '12px 20px',
              borderRadius: '12px',
              fontSize: '13px',
              fontWeight: 600,
              zIndex: 1000,
              boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
              display: 'flex',
              gap: '20px',
              alignItems: 'center',
            }}
          >
            <span style={{ color: '#666' }}>
              📍 {((routeGeoJson.features[0].properties.distance || 0) / 1000).toFixed(2)} km
            </span>
            <span style={{ color: '#666' }}>
              ⏱️ {Math.round((routeGeoJson.features[0].properties.duration || 0) / 60)} min
            </span>
          </div>
        )}

        {/* Markers */}
        {useMemo(() => {
          if (!markers || markers.length === 0) return null;
          
          return markers.map((marker, index) => {
            const style = getMarkerStyle(marker);
            const isDriver = marker.type === 'driver';
            
            // Validate marker position
            if (!marker.position || marker.position.length !== 2 || 
                isNaN(marker.position[0]) || isNaN(marker.position[1])) {
              return null;
            }
            
            return (
            <Marker
              key={`${marker.type || 'default'}-${index}-${marker.position[0]}-${marker.position[1]}`}
              longitude={marker.position[1]}
              latitude={marker.position[0]}
              anchor="center"
            >
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {/* Pulse animation for driver */}
                {style.pulse && (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        width: style.size + 20,
                        height: style.size + 20,
                        borderRadius: '50%',
                        backgroundColor: style.backgroundColor,
                        opacity: 0.2,
                        animation: 'pulse 2s infinite',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        width: style.size + 12,
                        height: style.size + 12,
                        borderRadius: '50%',
                        backgroundColor: style.backgroundColor,
                        opacity: 0.3,
                        animation: 'pulse 2s infinite 0.5s',
                      }}
                    />
                  </>
                )}
                {/* Main marker */}
                <div
                  style={{
                    width: style.size,
                    height: style.size,
                    borderRadius: '50%',
                    backgroundColor: style.backgroundColor,
                    border: `5px solid ${style.borderColor}`,
                    boxShadow: style.shadow ? '0 6px 20px rgba(0,0,0,0.5), 0 0 0 2px rgba(255,255,255,0.3)' : '0 4px 12px rgba(0,0,0,0.4)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: style.size * 0.7,
                    position: 'relative',
                    zIndex: 1000,
                    transition: isDriver ? 'all 0.5s ease' : 'none',
                    transform: isDriver ? 'scale(1)' : 'none',
                    pointerEvents: 'auto',
                  }}
                  title={marker.title || style.icon}
                >
                  <span 
                    style={{ 
                      fontSize: style.size * 0.6,
                      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
                      display: 'block',
                      lineHeight: 1,
                    }}
                  >
                    {style.icon}
                  </span>
                </div>
                {/* Label for driver */}
                {isDriver && (
                  <div
                    style={{
                      position: 'absolute',
                      top: style.size + 10,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      backgroundColor: '#000',
                      color: '#fff',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 'bold',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                      zIndex: 1001,
                      border: '2px solid #fff',
                      pointerEvents: 'none',
                    }}
                  >
                    Driver
                  </div>
                )}
                {/* Label for pickup/dropoff */}
                {(marker.type === 'pickup' || marker.type === 'dropoff') && (
                  <div
                    style={{
                      position: 'absolute',
                      top: style.size + 10,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      backgroundColor: marker.type === 'pickup' ? '#1DB954' : '#E50914',
                      color: '#fff',
                      padding: '4px 10px',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: 'bold',
                      whiteSpace: 'nowrap',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                      zIndex: 1001,
                      pointerEvents: 'none',
                    }}
                  >
                    {marker.type === 'pickup' ? 'PICKUP' : 'DROPOFF'}
                  </div>
                )}
              </div>
            </Marker>
            );
          }).filter(Boolean);
        }, [markers])}
        </Map>
      ) : (
        <div style={{ 
          width: '100%', 
          height: '100%', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          backgroundColor: '#f5f5f5',
        }}>
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <p style={{ color: '#d32f2f', marginBottom: '10px', fontWeight: 600 }}>Mapbox token required</p>
            <p style={{ color: '#666', fontSize: '14px' }}>
              Please add VITE_MAPBOX_TOKEN to your .env file and restart the dev server
            </p>
            <p style={{ color: '#999', fontSize: '12px', marginTop: '10px' }}>
              Current token status: {mapboxToken ? 'Found' : 'Not found'}
            </p>
          </div>
        </div>
      )}
      {mapError && (
        <div style={{
          position: 'absolute',
          top: 10,
          left: 10,
          right: 10,
          backgroundColor: 'rgba(211, 47, 47, 0.9)',
          color: 'white',
          padding: '10px',
          borderRadius: '4px',
          fontSize: '12px',
          zIndex: 1000,
        }}>
          Map Error: {mapError}
        </div>
      )}
      <style>{`
        @keyframes pulse {
          0% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.3);
            opacity: 0.1;
          }
          100% {
            transform: scale(1);
            opacity: 0.3;
          }
        }
        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
};
