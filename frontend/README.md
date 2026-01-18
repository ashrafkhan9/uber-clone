# Uber Clone Frontend

React + TypeScript frontend for the Uber-like ride-sharing application.

## Technology Stack

- **React 18** with TypeScript
- **Vite** - Fast build tool
- **React Router** - Routing
- **React Query** - Server state management
- **Material-UI** - UI components
- **Axios** - HTTP client
- **Socket.io-client** - Real-time updates
- **React Leaflet** - Maps (to be integrated)

## Project Structure

```
frontend/
├── src/
│   ├── components/      # Reusable components
│   ├── pages/          # Page components
│   ├── services/       # API services
│   ├── context/        # React Context
│   ├── types/          # TypeScript types
│   └── utils/         # Helper functions
├── public/            # Static assets
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Backend services running (see main README)

### Installation

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Environment Variables

Create a `.env` file in the frontend directory:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3004
```

## Features Implemented

- ✅ User authentication (Login/Register)
- ✅ Protected routes
- ✅ API client setup
- ✅ Auth context
- ✅ Basic rider home page
- ✅ Material-UI integration

## Features To Be Implemented

- [ ] Map integration (React Leaflet)
- [ ] Real-time location tracking
- [ ] Driver dashboard
- [ ] Ride history
- [ ] Payment management
- [ ] Rating system
- [ ] Notifications

## API Integration

All API calls go through the API Gateway at `http://localhost:3000`.

The frontend uses:
- Axios for HTTP requests
- JWT tokens stored in localStorage
- Automatic token injection in requests
- Error handling and redirects

## Next Steps

1. Integrate map component for location selection
2. Add real-time ride tracking
3. Build driver dashboard
4. Implement payment flow
5. Add rating system
