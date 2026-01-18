# Backend Setup Guide

## Option 1: Using Docker (Recommended)

### Step 1: Install Docker Desktop

1. Download Docker Desktop for Windows from: https://www.docker.com/products/docker-desktop/
2. Install and restart your computer if prompted
3. Start Docker Desktop and wait for it to fully start (whale icon in system tray)

### Step 2: Verify Docker Installation

Open PowerShell and run:
```powershell
docker --version
docker-compose --version
```

### Step 3: Start All Services

Navigate to the project directory and run:
```powershell
docker-compose up -d
```

This will:
- Download all required images (PostgreSQL, MongoDB, Redis, RabbitMQ)
- Build all microservices
- Start all services in the background

### Step 4: Check Service Status

```powershell
docker-compose ps
```

### Step 5: View Logs

View logs for all services:
```powershell
docker-compose logs -f
```

View logs for a specific service:
```powershell
docker-compose logs -f api-gateway
docker-compose logs -f user-service
```

### Step 6: Verify Services are Running

Test the API Gateway:
```powershell
curl http://localhost:3000/health
```

Or open in browser: http://localhost:3000/health

### Step 7: Stop Services

```powershell
docker-compose down
```

To stop and remove all data:
```powershell
docker-compose down -v
```

---

## Option 2: Local Development (Without Docker)

### Prerequisites

- Node.js 20+ installed
- PostgreSQL installed and running
- MongoDB installed and running
- Redis installed and running
- RabbitMQ installed and running

### Step 1: Install Dependencies

```powershell
# Install shared package
cd shared
npm install
npm run build

# Install each service
cd ../api-gateway
npm install

cd ../services/user-service
npm install

cd ../services/driver-service
npm install

cd ../services/ride-service
npm install

cd ../services/location-service
npm install

cd ../services/payment-service
npm install

cd ../services/notification-service
npm install

cd ../services/rating-service
npm install
```

### Step 2: Set Up Databases

Create databases for each service:
- userdb
- driverdb
- ridedb
- paymentdb
- ratingdb
- locationdb (MongoDB)
- notificationdb (MongoDB)

### Step 3: Create .env Files

Create `.env` files in each service directory with appropriate database connections.

### Step 4: Start Services

Open multiple terminal windows and start each service:

**Terminal 1 - API Gateway:**
```powershell
cd api-gateway
npm run dev
```

**Terminal 2 - User Service:**
```powershell
cd services/user-service
npm run dev
```

**Terminal 3 - Driver Service:**
```powershell
cd services/driver-service
npm run dev
```

**Terminal 4 - Ride Service:**
```powershell
cd services/ride-service
npm run dev
```

**Terminal 5 - Location Service:**
```powershell
cd services/location-service
npm run dev
```

**Terminal 6 - Payment Service:**
```powershell
cd services/payment-service
npm run dev
```

**Terminal 7 - Notification Service:**
```powershell
cd services/notification-service
npm run dev
```

**Terminal 8 - Rating Service:**
```powershell
cd services/rating-service
npm run dev
```

---

## Troubleshooting

### Docker Issues

**Port already in use:**
- Stop other services using the ports (3000-3007, 5432-5436, 27017-27018, 6379, 5672, 15672)
- Or modify ports in `docker-compose.yml`

**Services not starting:**
```powershell
docker-compose logs <service-name>
```

**Rebuild services:**
```powershell
docker-compose up -d --build
```

### Database Connection Issues

- Ensure databases are running
- Check environment variables in `docker-compose.yml`
- Verify network connectivity between services

### Common Ports Used

- 3000: API Gateway
- 3001: User Service
- 3002: Driver Service
- 3003: Ride Service
- 3004: Location Service
- 3005: Payment Service
- 3006: Notification Service
- 3007: Rating Service
- 5432-5436: PostgreSQL instances
- 27017-27018: MongoDB instances
- 6379: Redis
- 5672: RabbitMQ
- 15672: RabbitMQ Management UI

---

## Quick Test

Once services are running, test the API:

1. **Health Check:**
   ```powershell
   curl http://localhost:3000/health
   ```

2. **Register a User:**
   ```powershell
   curl -X POST http://localhost:3000/api/users/auth/register `
     -H "Content-Type: application/json" `
     -d '{\"email\":\"test@example.com\",\"password\":\"test123\",\"name\":\"Test User\",\"phone\":\"+1234567890\",\"role\":\"rider\"}'
   ```

3. **Login:**
   ```powershell
   curl -X POST http://localhost:3000/api/users/auth/login `
     -H "Content-Type: application/json" `
     -d '{\"email\":\"test@example.com\",\"password\":\"test123\"}'
   ```

---

## Next Steps

After the backend is running:
1. Test all API endpoints
2. Connect a frontend application
3. Set up monitoring and logging
4. Configure production environment variables


