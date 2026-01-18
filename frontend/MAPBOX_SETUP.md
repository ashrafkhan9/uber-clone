# Mapbox Setup Guide (Optional)

## About Mapbox

Mapbox is a free, beautiful mapping service that works without requiring billing setup. The map will work even without an API token, but having one gives you:
- Higher rate limits
- Custom map styles
- Better performance

## Getting a Free Mapbox Token (Optional)

1. Go to [Mapbox](https://www.mapbox.com/) and sign up for a free account
2. Go to your [Account page](https://account.mapbox.com/)
3. Copy your **Default Public Token**
4. Add it to `frontend/.env`:
   ```env
   VITE_MAPBOX_TOKEN=your-mapbox-token-here
   ```
5. Restart the frontend dev server

## Free Tier Limits

- **50,000 map loads per month** (free)
- **No credit card required**
- **No billing setup needed**

## Works Without Token

The map will work even without a token, but you'll see a watermark and have lower rate limits. For development and testing, this is perfectly fine!

## Why Mapbox Instead of Google Maps?

- ✅ **No billing required** - Works immediately
- ✅ **Free tier** - 50,000 map loads/month
- ✅ **Beautiful maps** - Modern, clean design
- ✅ **Easy setup** - Just add token to .env (optional)
- ✅ **No credit card** - Sign up and go!

