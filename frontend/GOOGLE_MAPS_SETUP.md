# Google Maps Setup Guide

## Getting a Google Maps API Key

Google Maps requires an API key to work. Here's how to get one:

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable billing (Google provides $200 free credit per month)

### Step 2: Enable Maps JavaScript API

1. Go to [APIs & Services > Library](https://console.cloud.google.com/apis/library)
2. Search for "Maps JavaScript API"
3. Click "Enable"

### Step 3: Create API Key

1. Go to [APIs & Services > Credentials](https://console.cloud.google.com/apis/credentials)
2. Click "Create Credentials" > "API Key"
3. Copy your API key

### Step 4: Restrict API Key (Recommended for Production)

1. Click on your API key to edit it
2. Under "API restrictions", select "Restrict key"
3. Choose "Maps JavaScript API"
4. Under "Application restrictions", you can restrict by HTTP referrer (for web)

### Step 5: Add to Frontend

1. Create or edit `frontend/.env` file:
```env
VITE_GOOGLE_MAPS_API_KEY=YOUR_API_KEY_HERE
```

2. Restart the frontend dev server:
```bash
cd frontend
npm run dev
```

## Free Alternative (No API Key Required)

If you don't want to use Google Maps, you can use **Mapbox** which also looks great and has a generous free tier:

1. Sign up at [Mapbox](https://www.mapbox.com/)
2. Get your access token
3. We can update the code to use Mapbox instead

## Current Implementation

The app will work without an API key but will show an error message. The map will still function for basic location selection, but won't display the actual map tiles.

For development/testing, you can:
- Use Google Maps with a free API key (has free tier)
- Use Mapbox (also has free tier)
- Keep using OpenStreetMap (current Leaflet implementation) - free but less polished

