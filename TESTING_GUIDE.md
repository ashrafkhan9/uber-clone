# Testing Guide - Uber Microservices Application

## Prerequisites

1. **Backend Services Running**
   - Docker Desktop must be running
   - All services should be up via `docker-compose up`

2. **Frontend Running**
   - Frontend dev server should be running on `http://localhost:5173`

## Step 1: Start Backend Services

```bash
# Navigate to project root
cd C:\Users\hp\uber

# Start all services
docker-compose up -d

# Check if all services are running
docker-compose ps
```

Expected output: All 8 services should be in "Up" status:
- api-gateway (port 3000)
- user-service (port 3001)
- driver-service (port 3002)
- ride-service (port 3003)
- location-service (port 3004)
- payment-service (port 3005)
- notification-service (port 3006)
- rating-service (port 3007)

## Step 2: Start Frontend

```bash
# Navigate to frontend directory
cd C:\Users\hp\uber\frontend

# Start dev server (if not already running)
npm run dev
```

Frontend should be available at: `http://localhost:5173`

## Step 3: Test as a Rider

### 3.1 Register/Login as Rider

1. Open browser: `http://localhost:5173`
2. If not logged in, go to Register page
3. Create a new account:
   - Email: `rider@test.com`
   - Password: `password123`
   - Name: `Test Rider`
   - Phone: `1234567890`
   - Role: Select **Rider**
4. Click Register, then Login

### 3.2 Request a Ride

1. On the home page, you'll see a map
2. Click on the map to set **Pickup Location** (green marker)
3. Click again to set **Dropoff Location** (red marker)
4. Click "Request Ride" button
5. You should be redirected to `/ride/:id` (Active Ride page)

### 3.3 Monitor Active Ride

On the Active Ride page, you should see:
- **Ride Status**: "PENDING" (yellow chip)
- **Map**: Showing pickup (green) and dropoff (red) markers
- **Message**: "Waiting for a driver to accept your ride request..."
- **Cancel Ride** button

### 3.4 Check Browser Console

Open Developer Tools (F12) → Console tab:
- Look for: `Socket connected` message
- Check for any WebSocket connection errors

## Step 4: Test as a Driver

### 4.1 Register/Login as Driver

1. Open a **new browser window** (or incognito) for driver testing
2. Navigate to: `http://localhost:5173`
3. Register a new account:
   - Email: `driver@test.com`
   - Password: `password123`
   - Name: `Test Driver`
   - Phone: `9876543210`
   - Role: Select **Driver**
4. Click Register, then Login

### 4.2 Complete Driver Profile

1. After login, you may need to complete driver profile via API
2. Or use the driver dashboard if available

### 4.3 Go Online

1. Navigate to: `http://localhost:5173/driver/dashboard`
2. Toggle the "Online" switch to **ON**
3. Status should change to "Online - Accepting Rides"
4. Check console for: `Socket connected`

### 4.4 Receive Ride Request

1. With driver online, go back to rider window
2. The ride request should appear in driver dashboard
3. Driver should see a card with:
   - "New Ride Request"
   - Estimated fare
   - **Accept** and **Decline** buttons

### 4.5 Accept Ride

1. Click **Accept** button in driver dashboard
2. Ride status should update to "ACCEPTED" (blue chip)
3. Rider should see status change to "ACCEPTED"
4. Message: "Driver has accepted your ride! They're on their way..."

## Step 5: Test Real-Time Location Updates

### 5.1 Simulate Driver Location Updates

The driver can send location updates via WebSocket. In a real app, this would be automatic via GPS.

**Option A: Use Browser Console (Driver Window)**

1. Open Developer Tools (F12) → Console
2. Run this command:
```javascript
// Get socket instance (if exposed)
// Or use the socket service directly
```

**Option B: Test via API/Backend**

Location updates are typically sent automatically when driver app tracks GPS. For testing, you can:

1. Check backend logs for location updates
2. Verify WebSocket events in browser Network tab → WS filter

### 5.2 Verify Real-Time Updates

1. In **Rider window** (Active Ride page):
   - After driver accepts, status should be "ACCEPTED"
   - When ride starts, status changes to "IN-PROGRESS"
   - Driver location marker should appear on map (blue marker)
   - Location should update in real-time

2. Check Browser Console:
   - Look for `location-update` events
   - Look for `ride-status-update` events

## Step 6: Test Ride Completion

### 6.1 Complete Ride (Driver)

1. In driver dashboard, there should be an option to complete ride
2. Or use API endpoint: `POST /api/rides/:id/complete`

### 6.2 Verify Completion (Rider)

1. Rider should see status change to "COMPLETED" (green chip)
2. Message: "Ride completed! Thank you for using our service."
3. "Book Another Ride" button appears

## Step 7: Test WebSocket Connection

### 7.1 Check WebSocket in Browser

1. Open Developer Tools (F12) → Network tab
2. Filter by "WS" (WebSocket)
3. You should see a connection to `ws://localhost:3000/socket.io/...`
4. Status should be "101 Switching Protocols"

### 7.2 Monitor WebSocket Messages

1. Click on the WebSocket connection
2. Go to "Messages" tab
3. You should see:
   - Connection handshake
   - `join-ride` events
   - `location-update` events (if driver is moving)
   - `ride-status-update` events

## Step 8: Test Error Scenarios

### 8.1 Cancel Ride (Rider)

1. On Active Ride page, click "Cancel Ride"
2. Confirm cancellation
3. Status should change to "CANCELLED"
4. Redirect to home page

### 8.2 Network Disconnection

1. Disconnect internet briefly
2. WebSocket should attempt reconnection
3. Check console for reconnection messages
4. Reconnect internet - should auto-reconnect

### 8.3 Multiple Riders/Drivers

1. Open multiple browser windows
2. Register multiple riders and drivers
3. Test concurrent ride requests
4. Verify each driver receives appropriate requests

## Troubleshooting

### Issue: Socket not connecting

**Symptoms:**
- Console shows: `Socket connection error`
- No WebSocket connection in Network tab

**Solutions:**
1. Check if backend services are running: `docker-compose ps`
2. Verify API Gateway is accessible: `http://localhost:3000`
3. Check browser console for CORS errors
4. Verify `VITE_API_BASE_URL` in `.env` file (should be `http://localhost:3000`)

### Issue: No ride requests appearing for driver

**Symptoms:**
- Driver is online but no requests appear

**Solutions:**
1. Verify driver profile is complete
2. Check driver status is "online" in database
3. Verify ride was created successfully (check rider console)
4. Check backend logs: `docker-compose logs ride-service`
5. Check WebSocket connection is active

### Issue: Location updates not showing

**Symptoms:**
- Driver location marker not appearing on map

**Solutions:**
1. Verify WebSocket is connected (check Network tab)
2. Check console for `location-update` events
3. Verify driver is sending location updates
4. Check `useRide` hook is listening to socket events
5. Verify ride status is "accepted" or "in-progress"

### Issue: Ride status not updating

**Symptoms:**
- Status stuck on "PENDING"

**Solutions:**
1. Check backend logs: `docker-compose logs ride-service`
2. Verify driver accepted the ride
3. Check WebSocket `ride-status-update` events
4. Verify React Query is invalidating cache correctly
5. Check browser console for errors

## Quick Test Checklist

- [ ] Backend services running (`docker-compose ps`)
- [ ] Frontend running (`http://localhost:5173`)
- [ ] Rider can register/login
- [ ] Rider can request a ride
- [ ] Rider redirected to Active Ride page
- [ ] WebSocket connects (check Network tab)
- [ ] Driver can register/login
- [ ] Driver can go online
- [ ] Driver receives ride request
- [ ] Driver can accept ride
- [ ] Ride status updates in real-time
- [ ] Driver location appears on map (if available)
- [ ] Ride can be completed
- [ ] Ride can be cancelled

## API Testing (Optional)

You can also test endpoints directly using curl or Postman:

```bash
# Register rider
curl -X POST http://localhost:3000/api/users/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"rider@test.com","password":"password123","name":"Test Rider","phone":"1234567890","role":"rider"}'

# Login
curl -X POST http://localhost:3000/api/users/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"rider@test.com","password":"password123"}'

# Create ride (use token from login)
curl -X POST http://localhost:3000/api/rides \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"pickupLocation":{"latitude":40.7128,"longitude":-74.0060},"dropoffLocation":{"latitude":40.7589,"longitude":-73.9851}}'
```

## Next Steps

After testing Phase 3 features, you can proceed to:
- **Phase 4**: Enhanced driver features (earnings, ride history)
- **Phase 5**: Additional features (payments, ratings, notifications)

