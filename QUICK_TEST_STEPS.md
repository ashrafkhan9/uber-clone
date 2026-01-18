# Quick Test Steps - Real-Time Features

## 🚀 Quick Start (5 minutes)

### Step 1: Start Backend
```powershell
cd C:\Users\hp\uber
docker-compose up -d
```

Wait ~30 seconds for all services to start. Verify:
```powershell
docker-compose ps
```
All 8 services should show "Up" status.

### Step 2: Start Frontend
```powershell
cd C:\Users\hp\uber\frontend
npm run dev
```

Frontend opens at: `http://localhost:5173`

---

## 🧪 Test Scenario: Complete Ride Flow

### Test as RIDER (Window 1)

1. **Register/Login**
   - Go to: `http://localhost:5173/register`
   - Email: `rider@test.com`
   - Password: `password123`
   - Role: **Rider**
   - Register → Login

2. **Request Ride**
   - On home page, click map to set pickup (green marker)
   - Click again to set dropoff (red marker)
   - Click "Request Ride"
   - ✅ Should redirect to `/ride/:id`

3. **Monitor Active Ride**
   - Status: "PENDING" (yellow)
   - Map shows pickup & dropoff
   - Open DevTools (F12) → Console
   - ✅ Should see: `Socket connected`

### Test as DRIVER (Window 2 - New Browser/Incognito)

1. **Register/Login**
   - Go to: `http://localhost:5173/register`
   - Email: `driver@test.com`
   - Password: `password123`
   - Role: **Driver**
   - Register → Login

2. **Complete Driver Profile** (if needed)
   - You may need to register driver profile via API first
   - Or check if dashboard allows profile completion

3. **Go Online**
   - Navigate to: `http://localhost:5173/driver/dashboard`
   - Toggle "Online" switch to **ON**
   - ✅ Status should show "Online - Accepting Rides"
   - ✅ Console should show: `Socket connected`

4. **Receive & Accept Ride**
   - ✅ Ride request card should appear
   - Click **Accept**
   - ✅ Status in rider window should change to "ACCEPTED"

### Test Real-Time Updates

1. **Send Driver Location** (Driver Window)
   - Open DevTools Console
   - Get your driver ID from profile
   - Run this (replace DRIVER_ID):
   ```javascript
   // In browser console, you can test via API
   fetch('http://localhost:3000/api/locations/driver', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json',
       'Authorization': 'Bearer ' + localStorage.getItem('token')
     },
     body: JSON.stringify({
       driverId: 'YOUR_DRIVER_ID',
       latitude: 40.7128,
       longitude: -74.0060
     })
   })
   ```

2. **Verify in Rider Window**
   - ✅ Driver marker (blue) should appear on map
   - ✅ Location updates in real-time

---

## 🔍 Verification Checklist

### WebSocket Connection
- [ ] Open DevTools → Network tab
- [ ] Filter by "WS" (WebSocket)
- [ ] Should see: `ws://localhost:3000/socket.io/...`
- [ ] Status: "101 Switching Protocols"

### Console Messages
- [ ] `Socket connected` (both windows)
- [ ] `join-ride` events
- [ ] `location-update` events (when driver sends location)
- [ ] `ride-status-update` events

### UI Updates
- [ ] Ride status changes in real-time
- [ ] Driver marker appears on map
- [ ] Location updates smoothly
- [ ] Messages update based on status

---

## 🐛 Common Issues & Fixes

### ❌ "Socket connection error"
**Fix:**
1. Check backend: `docker-compose ps`
2. Verify API Gateway: `http://localhost:3000`
3. Check browser console for CORS errors

### ❌ "No ride requests for driver"
**Fix:**
1. Verify driver is online (toggle switch)
2. Check driver profile exists
3. Verify ride was created (check rider console)
4. Check backend logs: `docker-compose logs ride-service`

### ❌ "Location not updating"
**Fix:**
1. Verify WebSocket connected (Network tab)
2. Check driver is sending updates
3. Verify ride status is "accepted" or "in-progress"
4. Check console for `location-update` events

---

## 📊 Expected Flow

```
Rider                    Driver                    Backend
  |                         |                         |
  |-- Request Ride -------->|                         |
  |                         |                         |-- Create Ride
  |<-- Ride ID ------------|                         |
  |                         |                         |
  |-- Join Ride Room ----->|                         |
  |                         |                         |
  |                         |-- Go Online ----------->|
  |                         |                         |-- Status: Online
  |                         |                         |
  |                         |<-- Ride Request -------|
  |                         |                         |
  |                         |-- Accept Ride --------->|
  |                         |                         |-- Status: Accepted
  |<-- Status Update ------|                         |
  |                         |                         |
  |                         |-- Send Location ------->|
  |                         |                         |-- Broadcast
  |<-- Location Update ----|                         |
  |                         |                         |
  |-- Complete Ride ------->|                         |
  |                         |                         |-- Status: Completed
```

---

## 🎯 Quick API Tests

### Test Registration
```bash
curl -X POST http://localhost:3000/api/users/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"test@test.com\",\"password\":\"test123\",\"name\":\"Test\",\"phone\":\"123\",\"role\":\"rider\"}"
```

### Test Login
```bash
curl -X POST http://localhost:3000/api/users/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"test@test.com\",\"password\":\"test123\"}"
```

### Test Create Ride (use token from login)
```bash
curl -X POST http://localhost:3000/api/rides \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d "{\"pickupLocation\":{\"latitude\":40.7128,\"longitude\":-74.0060},\"dropoffLocation\":{\"latitude\":40.7589,\"longitude\":-73.9851}}"
```

---

## ✅ Success Criteria

You've successfully tested if:
- ✅ Rider can request ride
- ✅ Driver receives ride request
- ✅ Driver can accept ride
- ✅ Status updates in real-time
- ✅ WebSocket connection is active
- ✅ Location updates work (if driver sends location)
- ✅ Ride can be completed/cancelled

---

For detailed testing guide, see: `TESTING_GUIDE.md`
For driver location testing, see: `TEST_DRIVER_LOCATION.md`

