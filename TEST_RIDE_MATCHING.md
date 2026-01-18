# Testing Ride Request Flow

## Current Status
✅ Backend services updated to broadcast ride requests
✅ Frontend updated to fetch and display pending rides
✅ WebSocket integration for real-time updates

## How to Test

### Step 1: Make Sure Driver is Online
1. **Driver Dashboard**: Go to `http://localhost:5173/driver/dashboard`
2. **Toggle Switch**: Make sure the "Online" toggle is **ON** (black circle on the right)
3. **Check Console**: Should see "Socket connected"

### Step 2: Request a Ride (Rider)
1. **Rider Window**: Go to `http://localhost:5173`
2. **Select Locations**: Click on maps to set pickup and dropoff
3. **Click "Request Ride"**
4. **Check Console**: Should see ride created successfully

### Step 3: Check Driver Dashboard
1. **Driver Window**: Check the "Pending Ride Requests" section
2. **Should See**: 
   - A card with ride details (fare, distance, pickup/dropoff)
   - "Accept Ride" and "Decline" buttons

### Step 4: Accept Ride
1. **Click "Accept Ride"** button
2. **Rider Window**: Should see status change to "ACCEPTED"

## Debugging

### If Ride Doesn't Appear:

1. **Check Browser Console (Driver)**:
   - Open DevTools (F12) → Console
   - Look for:
     - `Pending rides fetched: [...]` - Shows API response
     - `New ride request via WebSocket: {...}` - Shows WebSocket event
     - Any error messages

2. **Check Network Tab (Driver)**:
   - Open DevTools (F12) → Network
   - Look for GET request to `/api/rides?status=pending&role=driver`
   - Check response status and data

3. **Check Backend Logs**:
   ```powershell
   docker-compose logs --tail=30 ride-service
   docker-compose logs --tail=30 location-service
   ```
   - Look for "Broadcasted ride request" messages
   - Check for any errors

4. **Verify Driver Status**:
   - Make sure driver toggle is ON
   - Check that driver profile exists
   - Verify driver status in database is "online"

### Common Issues:

**Issue**: No rides appear even when online
- **Fix**: Check if query is enabled (driver must be online AND profile loaded)
- **Fix**: Check browser console for API errors
- **Fix**: Verify backend services are running

**Issue**: WebSocket not receiving events
- **Fix**: Check WebSocket connection in Network tab
- **Fix**: Verify location service is running
- **Fix**: Check console for "Socket connected" message

**Issue**: API returns empty array
- **Fix**: Check if there are actually pending rides in database
- **Fix**: Verify the query parameters (status=pending, role=driver)
- **Fix**: Check backend logs for SQL query errors

## Manual Test Commands

### Check Pending Rides via API:
```powershell
# Get driver token from browser localStorage
# Then test API directly:
curl -X GET "http://localhost:3000/api/rides?status=pending&role=driver" -H "Authorization: Bearer YOUR_TOKEN"
```

### Check Backend Logs:
```powershell
# Ride service logs
docker-compose logs -f ride-service

# Location service logs  
docker-compose logs -f location-service
```

## Expected Behavior

1. **Rider requests ride** → Ride created in database with status "pending"
2. **Backend broadcasts** → WebSocket event sent to all connected drivers
3. **Driver receives** → Either via WebSocket (real-time) or API polling (every 5 seconds)
4. **Ride appears** → In "Pending Ride Requests" section
5. **Driver accepts** → Ride status changes to "accepted", driver status to "busy"
6. **Rider sees update** → Status changes to "ACCEPTED" in real-time

## Next Steps

If rides still don't appear:
1. Check browser console for specific errors
2. Check backend logs for broadcast messages
3. Verify WebSocket connection is active
4. Test API endpoint directly with curl/Postman

