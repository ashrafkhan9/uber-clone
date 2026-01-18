# Testing Driver Location Updates

## Quick Test: Simulate Driver Location Updates

Since the driver app would normally send GPS updates automatically, here's how to test location updates manually:

## Method 1: Using Browser Console (Driver Window)

1. **Open Driver Dashboard** in browser: `http://localhost:5173/driver/dashboard`
2. **Open Developer Tools** (F12) → Console tab
3. **Get Socket Instance** and send location update:

```javascript
// Access the socket from the React component (if exposed)
// Or use the socket service directly
import { getSocket } from './services/socket';

// Get socket instance
const socket = getSocket();

// Send location update
socket.emit('location-update', {
  driverId: 'YOUR_DRIVER_ID', // Get this from driver profile
  latitude: 40.7128,
  longitude: -74.0060
});
```

## Method 2: Using API Endpoint

You can update driver location via REST API:

```bash
# Update driver location
curl -X POST http://localhost:3000/api/locations/driver \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_DRIVER_TOKEN" \
  -d '{
    "driverId": "YOUR_DRIVER_ID",
    "latitude": 40.7128,
    "longitude": -74.0060
  }'
```

This will:
1. Update location in MongoDB
2. Cache in Redis
3. Broadcast via WebSocket to all connected clients

## Method 3: Automated Test Script

Create a simple script to simulate moving driver:

```javascript
// test-location-updates.js
const io = require('socket.io-client');

const socket = io('http://localhost:3000', {
  path: '/socket.io',
  auth: {
    token: 'YOUR_DRIVER_JWT_TOKEN'
  }
});

socket.on('connect', () => {
  console.log('Connected!');
  
  // Simulate driver moving
  let lat = 40.7128;
  let lng = -74.0060;
  
  setInterval(() => {
    // Move driver slightly
    lat += 0.0001;
    lng += 0.0001;
    
    socket.emit('location-update', {
      driverId: 'YOUR_DRIVER_ID',
      latitude: lat,
      longitude: lng
    });
    
    console.log(`Location updated: ${lat}, ${lng}`);
  }, 2000); // Update every 2 seconds
});
```

Run with: `node test-location-updates.js`

## Method 4: Using Postman/Thunder Client

1. **POST** to `http://localhost:3000/api/locations/driver`
2. **Headers:**
   - `Content-Type: application/json`
   - `Authorization: Bearer YOUR_DRIVER_TOKEN`
3. **Body:**
```json
{
  "driverId": "YOUR_DRIVER_ID",
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

## Verify Location Updates

1. **Rider Window**: Open Active Ride page
2. **Check Map**: Driver marker should appear and update
3. **Browser Console**: Look for `location-update` events
4. **Network Tab**: Monitor WebSocket messages

## Expected Behavior

- ✅ Location updates broadcast to all connected clients
- ✅ Rider sees driver marker on map
- ✅ Marker position updates in real-time
- ✅ Location stored in MongoDB
- ✅ Location cached in Redis

