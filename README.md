# Uber Microservices Application

A full-featured Uber-like ride-sharing application built with microservices architecture using Node.js, TypeScript, and Docker.

## Architecture Overview

The application consists of 8 independent microservices, each with its own database and responsibilities:

1. **API Gateway** (Port 3000) - Single entry point for all client requests
2. **User Service** (Port 3001) - User authentication and profile management
3. **Driver Service** (Port 3002) - Driver registration and management
4. **Ride Service** (Port 3003) - Ride booking and driver matching
5. **Location Service** (Port 3004) - Real-time location tracking with WebSocket
6. **Payment Service** (Port 3005) - Payment processing and transactions
7. **Notification Service** (Port 3006) - Push notifications, SMS, and email
8. **Rating Service** (Port 3007) - Rating and review system

### Technology Stack

- **Runtime**: Node.js 20 with TypeScript
- **Framework**: Express.js
- **Databases**: 
  - PostgreSQL (for structured data)
  - MongoDB (for location and notification data)
  - Redis (for caching)
- **Message Queue**: RabbitMQ
- **Real-time**: Socket.io
- **Containerization**: Docker & Docker Compose

## Project Structure

```
uber/
├── api-gateway/          # API Gateway service
├── services/
│   ├── user-service/     # User authentication & management
│   ├── driver-service/   # Driver management
│   ├── ride-service/     # Ride booking & matching
│   ├── location-service/ # Real-time location tracking
│   ├── payment-service/  # Payment processing
│   ├── notification-service/ # Notifications
│   └── rating-service/   # Ratings & reviews
├── shared/               # Shared utilities, types, middleware
├── docker-compose.yml    # Service orchestration
└── README.md
```

## Prerequisites

- Docker and Docker Compose installed
- Node.js 20+ (for local development)
- npm or yarn

## Quick Start

### Using Docker Compose (Recommended)

1. Clone the repository:
```bash
git clone <repository-url>
cd uber
```

2. Start all services:
```bash
docker-compose up -d
```

3. Wait for all services to be ready (this may take a few minutes on first run)

4. Verify services are running:
```bash
docker-compose ps
```

5. Check service health:
```bash
curl http://localhost:3000/health
```

### Local Development

1. Install dependencies for each service:
```bash
cd shared && npm install && npm run build
cd ../api-gateway && npm install
cd ../services/user-service && npm install
# Repeat for other services...
```

2. Start databases and infrastructure:
```bash
docker-compose up -d postgres-user postgres-driver postgres-ride postgres-payment postgres-rating mongodb-location mongodb-notification redis rabbitmq
```

3. Start services individually:
```bash
# Terminal 1
cd api-gateway && npm run dev

# Terminal 2
cd services/user-service && npm run dev

# Repeat for other services...
```

## API Documentation

### Base URL
All API requests go through the API Gateway: `http://localhost:3000`

### Authentication
Most endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### User Service

#### Register
```http
POST /api/users/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe",
  "phone": "+1234567890",
  "role": "rider"
}
```

#### Login
```http
POST /api/users/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Get Profile
```http
GET /api/users/me
Authorization: Bearer <token>
```

### Driver Service

#### Register Driver
```http
POST /api/drivers
Authorization: Bearer <token>
Content-Type: application/json

{
  "licenseNumber": "DL123456",
  "vehicleType": "sedan",
  "vehicleModel": "Toyota Camry",
  "vehiclePlate": "ABC123"
}
```

#### Update Status
```http
PATCH /api/drivers/me/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "online"
}
```

### Ride Service

#### Create Ride Request
```http
POST /api/rides
Authorization: Bearer <token>
Content-Type: application/json

{
  "pickupLocation": {
    "latitude": 40.7128,
    "longitude": -74.0060,
    "address": "123 Main St"
  },
  "dropoffLocation": {
    "latitude": 40.7589,
    "longitude": -73.9851,
    "address": "456 Park Ave"
  }
}
```

#### Accept Ride (Driver)
```http
POST /api/rides/:id/accept
Authorization: Bearer <token>
```

#### Start Ride
```http
POST /api/rides/:id/start
Authorization: Bearer <token>
```

#### Complete Ride
```http
POST /api/rides/:id/complete
Authorization: Bearer <token>
Content-Type: application/json

{
  "duration": 1800
}
```

### Location Service

#### Update Driver Location
```http
POST /api/locations/driver
Content-Type: application/json

{
  "driverId": "driver-id",
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

#### Find Nearby Drivers
```http
POST /api/locations/nearby-drivers
Content-Type: application/json

{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "radius": 5
}
```

### Payment Service

#### Process Payment
```http
POST /api/payments
Content-Type: application/json

{
  "rideId": "ride-id",
  "userId": "user-id",
  "amount": 25.50,
  "paymentMethod": "card"
}
```

### Rating Service

#### Create Rating
```http
POST /api/ratings
Content-Type: application/json

{
  "rideId": "ride-id",
  "raterId": "user-id",
  "ratedId": "driver-id",
  "rating": 5,
  "comment": "Great driver!"
}
```

## WebSocket Connection

The Location Service supports WebSocket connections for real-time updates:

```javascript
const socket = io('http://localhost:3004');

// Join a ride room
socket.emit('join-ride', 'ride-id');

// Listen for location updates
socket.on('location-update', (data) => {
  console.log('Location update:', data);
});

// Send location update (driver)
socket.emit('location-update', {
  driverId: 'driver-id',
  latitude: 40.7128,
  longitude: -74.0060
});
```

## Environment Variables

Each service uses environment variables for configuration. Key variables:

- `PORT` - Service port
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` - Database connection
- `JWT_SECRET` - JWT signing secret
- `RABBITMQ_URL` - RabbitMQ connection string
- `REDIS_URL` - Redis connection string
- `MONGODB_URL` - MongoDB connection string

See `docker-compose.yml` for all environment variables.

## Database Schemas

### User Service (PostgreSQL)
- `users` - User accounts and authentication

### Driver Service (PostgreSQL)
- `drivers` - Driver profiles and status

### Ride Service (PostgreSQL)
- `rides` - Ride requests and status

### Location Service (MongoDB)
- `locations` - Driver locations with geospatial indexes

### Payment Service (PostgreSQL)
- `payments` - Payment transactions
- `payment_methods` - User payment methods

### Notification Service (MongoDB)
- `notifications` - User notifications

### Rating Service (PostgreSQL)
- `ratings` - Ride ratings and reviews
- `user_ratings` - Aggregated user ratings

## Message Queue Events

Services communicate asynchronously via RabbitMQ:

- `user.created` - New user registered
- `driver.created` - New driver registered
- `driver.status.changed` - Driver status updated
- `ride.created` - New ride request
- `ride.accepted` - Ride accepted by driver
- `ride.completed` - Ride completed
- `ride.cancelled` - Ride cancelled
- `payment.processed` - Payment completed
- `payment.failed` - Payment failed
- `rating.created` - New rating submitted

## Health Checks

All services expose a health check endpoint:
```http
GET /health
```

Response:
```json
{
  "status": "ok",
  "service": "service-name"
}
```

## Development

### Building Services

```bash
cd <service-directory>
npm install
npm run build
```

### Running Tests

(Add test commands when tests are implemented)

### Code Structure

Each service follows a similar structure:
- `src/index.ts` - Main application entry point
- `src/db.ts` - Database connection and schema
- `package.json` - Dependencies and scripts
- `tsconfig.json` - TypeScript configuration
- `Dockerfile` - Docker build configuration

## Production Considerations

Before deploying to production:

1. **Security**:
   - Change all default passwords
   - Use strong JWT secrets
   - Enable HTTPS/TLS
   - Implement rate limiting
   - Add input validation and sanitization

2. **Database**:
   - Use managed database services
   - Set up database backups
   - Configure connection pooling
   - Add database migrations

3. **Monitoring**:
   - Add logging (Winston, Pino)
   - Set up APM (Application Performance Monitoring)
   - Configure alerts
   - Add metrics collection

4. **Scaling**:
   - Use Kubernetes for orchestration
   - Implement service discovery
   - Add load balancing
   - Configure auto-scaling

5. **Payment**:
   - Integrate with real payment gateway (Stripe, PayPal)
   - Implement PCI compliance
   - Add fraud detection

6. **Notifications**:
   - Integrate with FCM for push notifications
   - Use Twilio for SMS
   - Configure email service (SendGrid, AWS SES)

## Troubleshooting

### Services not starting
- Check Docker logs: `docker-compose logs <service-name>`
- Verify ports are not in use
- Check database connections

### Database connection errors
- Ensure databases are running: `docker-compose ps`
- Check environment variables
- Verify network connectivity

### RabbitMQ connection issues
- Check RabbitMQ management UI: http://localhost:15672
- Default credentials: admin/admin
- Verify queue creation in logs

## License

MIT

## Contributing

(Add contribution guidelines)

