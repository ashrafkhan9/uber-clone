# Frontend Implementation Plan

## Overview

Build a modern, responsive web application for the Uber-like ride-sharing platform that connects to our microservices backend.

## Technology Stack

### Recommended Stack
- **Framework**: React 18+ with TypeScript
- **Build Tool**: Vite (fast development and building)
- **Routing**: React Router v6
- **State Management**: 
  - React Context API for global state (auth, user)
  - React Query (TanStack Query) for server state management
- **UI Framework**: 
  - Material-UI (MUI) or Tailwind CSS + Headless UI
  - React Leaflet for maps
- **HTTP Client**: Axios
- **WebSocket**: Socket.io-client for real-time location updates
- **Form Handling**: React Hook Form + Zod validation
- **Date/Time**: date-fns or dayjs

### Alternative Stacks
- **Vue 3 + TypeScript** (if preferred)
- **Next.js** (if SSR/SSG needed)
- **React Native** (for mobile app)

## Project Structure

```
uber/
├── frontend/
│   ├── public/
│   │   ├── index.html
│   │   └── assets/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # Reusable components
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   └── Loading.tsx
│   │   │   ├── layout/          # Layout components
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Footer.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   └── Layout.tsx
│   │   │   ├── map/              # Map components
│   │   │   │   ├── MapView.tsx
│   │   │   │   ├── LocationPicker.tsx
│   │   │   │   └── DriverMarker.tsx
│   │   │   └── ride/             # Ride-specific components
│   │   │       ├── RideCard.tsx
│   │   │       ├── RideStatus.tsx
│   │   │       └── RideHistory.tsx
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   │   ├── Login.tsx
│   │   │   │   ├── Register.tsx
│   │   │   │   └── ForgotPassword.tsx
│   │   │   ├── rider/
│   │   │   │   ├── Home.tsx          # Main ride booking page
│   │   │   │   ├── RideHistory.tsx
│   │   │   │   ├── Profile.tsx
│   │   │   │   └── PaymentMethods.tsx
│   │   │   ├── driver/
│   │   │   │   ├── Dashboard.tsx     # Driver dashboard
│   │   │   │   ├── RideRequests.tsx
│   │   │   │   ├── Earnings.tsx
│   │   │   │   └── Profile.tsx
│   │   │   └── shared/
│   │   │       ├── Notifications.tsx
│   │   │       └── Settings.tsx
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   ├── useRide.ts
│   │   │   ├── useLocation.ts
│   │   │   └── useSocket.ts
│   │   ├── services/
│   │   │   ├── api/
│   │   │   │   ├── client.ts        # Axios instance
│   │   │   │   ├── auth.ts
│   │   │   │   ├── rides.ts
│   │   │   │   ├── drivers.ts
│   │   │   │   ├── payments.ts
│   │   │   │   └── ratings.ts
│   │   │   └── socket.ts            # WebSocket service
│   │   ├── context/
│   │   │   ├── AuthContext.tsx
│   │   │   └── SocketContext.tsx
│   │   ├── utils/
│   │   │   ├── constants.ts
│   │   │   ├── helpers.ts
│   │   │   └── validation.ts
│   │   ├── types/
│   │   │   └── index.ts             # TypeScript types
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .env
├── api-gateway/
├── services/
└── ...
```

## Features to Implement

### 1. Authentication & Authorization
- [ ] User registration (rider/driver)
- [ ] Login/Logout
- [ ] JWT token management
- [ ] Protected routes
- [ ] Role-based access (rider vs driver)
- [ ] Password reset (optional)

### 2. Rider Features
- [ ] **Home Page**
  - [ ] Interactive map with current location
  - [ ] Pickup location picker
  - [ ] Dropoff location picker
  - [ ] Ride type selection
  - [ ] Fare estimate
  - [ ] Request ride button
- [ ] **Active Ride**
  - [ ] Real-time driver location on map
  - [ ] Driver information card
  - [ ] Ride status updates
  - [ ] Estimated arrival time
  - [ ] Cancel ride option
  - [ ] Contact driver button
- [ ] **Ride History**
  - [ ] List of past rides
  - [ ] Ride details
  - [ ] Receipt view
  - [ ] Re-ride option
- [ ] **Profile**
  - [ ] View/edit profile
  - [ ] Change password
  - [ ] Profile picture upload
- [ ] **Payment**
  - [ ] Add payment method
  - [ ] View payment methods
  - [ ] Set default payment
  - [ ] Payment history
- [ ] **Ratings**
  - [ ] Rate driver after ride
  - [ ] View past ratings

### 3. Driver Features
- [ ] **Dashboard**
  - [ ] Online/Offline toggle
  - [ ] Current ride status
  - [ ] Earnings summary
  - [ ] Today's stats
- [ ] **Ride Requests**
  - [ ] Incoming ride requests
  - [ ] Accept/Decline ride
  - [ ] View pickup/dropoff locations
  - [ ] Estimated fare
- [ ] **Active Ride**
  - [ ] Navigation to pickup
  - [ ] Start ride
  - [ ] Navigation to dropoff
  - [ ] Complete ride
  - [ ] Update location in real-time
- [ ] **Earnings**
  - [ ] Daily/Weekly/Monthly earnings
  - [ ] Earnings history
  - [ ] Payment breakdown
- [ ] **Profile**
  - [ ] Driver profile
  - [ ] Vehicle information
  - [ ] Documents upload
  - [ ] Verification status

### 4. Shared Features
- [ ] **Notifications**
  - [ ] Real-time notifications
  - [ ] Notification center
  - [ ] Mark as read
- [ ] **Settings**
  - [ ] App preferences
  - [ ] Language selection
  - [ ] Theme (light/dark mode)

## Key Components

### 1. Map Component
- Interactive map using React Leaflet or Google Maps
- Current location detection
- Location picker (pickup/dropoff)
- Driver location markers
- Route visualization
- Real-time location updates via WebSocket

### 2. Ride Request Flow
```
User selects locations → Fare estimate → Request ride → 
Driver matching → Driver accepts → Ride in progress → 
Ride completed → Payment → Rating
```

### 3. Real-time Updates
- WebSocket connection to Location Service
- Live driver location updates
- Ride status changes
- Push notifications

## API Integration

### API Client Setup
- Base URL: `http://localhost:3000` (API Gateway)
- JWT token in Authorization header
- Request/Response interceptors
- Error handling
- Retry logic

### API Endpoints to Use
- `POST /api/users/auth/register` - Register
- `POST /api/users/auth/login` - Login
- `GET /api/users/me` - Get profile
- `POST /api/rides` - Create ride
- `GET /api/rides` - Get ride history
- `POST /api/rides/:id/accept` - Accept ride (driver)
- `POST /api/rides/:id/complete` - Complete ride
- `POST /api/locations/nearby-drivers` - Find drivers
- `POST /api/payments` - Process payment
- `POST /api/ratings` - Submit rating

## State Management Strategy

### Global State (Context API)
- Authentication state
- Current user
- Active ride
- Socket connection

### Server State (React Query)
- Ride history
- Payment methods
- Notifications
- Driver earnings
- User profile

### Local State (useState)
- Form inputs
- UI state (modals, dropdowns)
- Map interactions

## UI/UX Design Considerations

### Design Principles
- **Mobile-first**: Responsive design for all screen sizes
- **Accessibility**: WCAG 2.1 compliance
- **Performance**: Fast loading, optimized images
- **User-friendly**: Intuitive navigation, clear CTAs

### Color Scheme
- Primary: Uber-like black/dark theme or modern blue
- Secondary: Accent colors for actions
- Success: Green for completed rides
- Warning: Orange for pending
- Error: Red for errors

### Key Screens
1. **Landing/Login** - Simple, clean authentication
2. **Rider Home** - Map-focused with easy ride booking
3. **Driver Dashboard** - Clear stats and quick actions
4. **Active Ride** - Real-time updates, clear status
5. **History** - Easy to scan, detailed when needed

## Development Phases

### Phase 1: Foundation (Week 1)
- [ ] Project setup (Vite + React + TypeScript)
- [ ] Routing setup
- [ ] API client configuration
- [ ] Authentication flow
- [ ] Basic layout components

### Phase 2: Core Features (Week 2-3)
- [ ] Map integration
- [ ] Ride booking flow (rider)
- [ ] Driver dashboard
- [ ] Ride acceptance (driver)
- [ ] Basic ride tracking

### Phase 3: Advanced Features (Week 4)
- [ ] Real-time location updates
- [ ] Payment integration
- [ ] Rating system
- [ ] Notifications
- [ ] Ride history

### Phase 4: Polish (Week 5)
- [ ] UI/UX improvements
- [ ] Error handling
- [ ] Loading states
- [ ] Responsive design
- [ ] Testing

## Environment Variables

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3004
VITE_MAP_API_KEY=your_map_api_key
```

## Dependencies

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "@tanstack/react-query": "^5.0.0",
    "axios": "^1.6.2",
    "socket.io-client": "^4.5.4",
    "react-leaflet": "^4.2.1",
    "leaflet": "^1.9.4",
    "react-hook-form": "^7.48.2",
    "zod": "^3.22.4",
    "@hookform/resolvers": "^3.3.2",
    "@mui/material": "^5.14.20",
    "@emotion/react": "^11.11.1",
    "@emotion/styled": "^11.11.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.43",
    "@types/react-dom": "^18.2.17",
    "@types/leaflet": "^1.9.8",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.8"
  }
}
```

## Testing Strategy

- Unit tests for utilities and helpers
- Component tests for key components
- Integration tests for critical flows
- E2E tests for complete user journeys

## Deployment

- Build: `npm run build`
- Static hosting: Vercel, Netlify, or AWS S3 + CloudFront
- Environment variables configuration
- API Gateway URL update for production

## Next Steps

1. Choose technology stack (React recommended)
2. Set up project structure
3. Implement authentication
4. Build core ride booking flow
5. Add real-time features
6. Polish and deploy

