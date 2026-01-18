import express from 'express';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

interface AuthRequest extends Request {
  user?: any;
}

function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log(`[Auth] No token for ${req.method} ${req.path}`);
    res.status(401).json({ success: false, error: 'Access token required' });
    return;
  }

  const jwtSecret = process.env.JWT_SECRET || 'your-secret-key';
  
  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = decoded;
    console.log(`[Auth] Token verified for ${req.method} ${req.path}`);
    next();
  } catch (error) {
    console.log(`[Auth] Token verification failed for ${req.method} ${req.path}:`, error);
    res.status(403).json({ success: false, error: 'Invalid or expired token' });
  }
}

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());

// Service URLs
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const DRIVER_SERVICE_URL = process.env.DRIVER_SERVICE_URL || 'http://localhost:3002';
const RIDE_SERVICE_URL = process.env.RIDE_SERVICE_URL || 'http://localhost:3003';
const LOCATION_SERVICE_URL = process.env.LOCATION_SERVICE_URL || 'http://localhost:3004';
const PAYMENT_SERVICE_URL = process.env.PAYMENT_SERVICE_URL || 'http://localhost:3005';
const NOTIFICATION_SERVICE_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
const RATING_SERVICE_URL = process.env.RATING_SERVICE_URL || 'http://localhost:3007';

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway' });
});

// Public routes (no authentication required)
// Use bodyParser only for these routes to forward raw body
app.use('/api/users/auth', express.json(), createProxyMiddleware({
  target: USER_SERVICE_URL,
  changeOrigin: true,
  pathRewrite: { '^/api/users/auth': '/api/users/auth' },
  timeout: 30000,
  proxyTimeout: 30000,
  onProxyReq: (proxyReq, req, res) => {
    if (req.body && Object.keys(req.body).length > 0) {
      const bodyData = JSON.stringify(req.body);
      proxyReq.setHeader('Content-Type', 'application/json');
      proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
      proxyReq.write(bodyData);
    }
  },
}));

// Protected routes (authentication required)
const protectedRoutes = [
  { path: '/api/users', service: USER_SERVICE_URL, rewrite: '/api/users' },
  { path: '/api/drivers', service: DRIVER_SERVICE_URL, rewrite: '/api/drivers' },
  { path: '/api/rides', service: RIDE_SERVICE_URL, rewrite: '/api/rides' },
  { path: '/api/locations', service: LOCATION_SERVICE_URL, rewrite: '/api/locations' },
  { path: '/api/payments', service: PAYMENT_SERVICE_URL, rewrite: '/api/payments' },
  { path: '/api/notifications', service: NOTIFICATION_SERVICE_URL, rewrite: '/api/notifications' },
  { path: '/api/ratings', service: RATING_SERVICE_URL, rewrite: '/api/ratings' },
];

// Parse JSON only for protected routes that need authentication
app.use('/api', express.json());

protectedRoutes.forEach(({ path, service, rewrite }) => {
  // Use a pattern that matches the path and all sub-paths
  app.use(path, authenticateToken, createProxyMiddleware({
    target: service,
    changeOrigin: true,
    // Preserve sub-paths (e.g., /api/drivers/me -> /api/drivers/me)
    pathRewrite: (reqPath, req) => {
      // Remove the matched prefix and add the rewrite prefix
      const pathRegex = new RegExp(`^${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
      const newPath = reqPath.replace(pathRegex, rewrite);
      console.log(`[Proxy] Rewriting ${req.method} ${reqPath} -> ${newPath}`);
      return newPath;
    },
    timeout: 30000,
    proxyTimeout: 30000,
    onProxyReq: (proxyReq, req, res) => {
      console.log(`[Proxy] Forwarding ${req.method} ${req.path} to ${service}`);
      if (req.body && Object.keys(req.body).length > 0) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
      }
    },
    onError: (err, req, res) => {
      console.error(`[Proxy] Error proxying ${req.method} ${req.path}:`, err);
    },
  }));
});

// WebSocket proxy for location service (handled separately in location service)
app.use('/socket.io', createProxyMiddleware({
  target: LOCATION_SERVICE_URL,
  changeOrigin: true,
  ws: true,
}));

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Gateway error:', err);
  res.status(500).json({ success: false, error: 'Internal gateway error' });
});

app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
});

