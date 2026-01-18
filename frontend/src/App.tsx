import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeContextProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { Layout } from './components/layout/Layout';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastProvider } from './components/common/ToastContainer';
// Import components directly (lazy loading can be re-enabled later if needed)
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { RiderHome } from './pages/rider/Home';
import { ActiveRide } from './pages/rider/ActiveRide';
import { DriverDashboard } from './pages/driver/Dashboard';
import { DriverRegister } from './pages/driver/Register';
import { DriverActiveRide } from './pages/driver/ActiveRide';
import { Profile } from './pages/shared/Profile';
import { RideHistory } from './pages/shared/RideHistory';
import { PaymentMethods } from './pages/shared/PaymentMethods';
import { NotificationsPage } from './pages/shared/Notifications';
import { SettingsPage } from './pages/shared/Settings';
import { DriverEarnings } from './pages/driver/Earnings';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AuthProvider>
          <ThemeContextProvider>
            <SocketProvider>
              <ToastProvider>
                <BrowserRouter>
                <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <RiderHome />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ride/:id"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <ActiveRide />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/driver/dashboard"
                  element={
                    <ProtectedRoute requiredRole="driver">
                      <Layout>
                        <DriverDashboard />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/driver/register"
                  element={
                    <ProtectedRoute requiredRole="driver">
                      <Layout>
                        <DriverRegister />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <Profile />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/rides/history"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <RideHistory />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings/payments"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <PaymentMethods />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <NotificationsPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <Layout>
                        <SettingsPage />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/driver/earnings"
                  element={
                    <ProtectedRoute requiredRole="driver">
                      <Layout>
                        <DriverEarnings />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/driver/ride/:id"
                  element={
                    <ProtectedRoute requiredRole="driver">
                      <Layout>
                        <DriverActiveRide />
                      </Layout>
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                </BrowserRouter>
              </ToastProvider>
            </SocketProvider>
          </ThemeContextProvider>
        </AuthProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );
}

export default App;
