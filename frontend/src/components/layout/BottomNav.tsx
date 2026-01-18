import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BottomNavigation, BottomNavigationAction, Paper, Badge } from '@mui/material';
import { Home, History, Notifications, Person, LocalTaxi } from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '../../services/api/notifications';
import { useMediaQuery, useTheme } from '@mui/material';

export const BottomNav: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const { data: unreadCountData } = useQuery({
    queryKey: ['notifications', 'unread-count', user?.id],
    queryFn: () => notificationsApi.getUnreadCount(user?.id || ''),
    enabled: !!user?.id && isAuthenticated,
    refetchInterval: 30000,
  });

  const unreadCount = unreadCountData?.data?.count || 0;

  // Don't show on login/register pages
  if (!isAuthenticated || !isMobile) {
    return null;
  }

  // Get current route value
  const getCurrentValue = () => {
    const path = location.pathname;
    if (path === '/' || path.startsWith('/ride/')) return 'home';
    if (path === '/rides/history') return 'history';
    if (path === '/notifications') return 'notifications';
    if (path === '/profile' || path === '/settings') return 'profile';
    if (path === '/driver/dashboard' || path.startsWith('/driver/ride/')) return 'dashboard';
    return 'home';
  };

  const handleChange = (event: React.SyntheticEvent, newValue: string) => {
    switch (newValue) {
      case 'home':
        navigate('/');
        break;
      case 'history':
        navigate('/rides/history');
        break;
      case 'notifications':
        navigate('/notifications');
        break;
      case 'profile':
        navigate('/profile');
        break;
      case 'dashboard':
        if (user?.role === 'driver') {
          navigate('/driver/dashboard');
        }
        break;
    }
  };

  return (
    <Paper
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        borderTop: '1px solid rgba(0, 0, 0, 0.12)',
        display: { xs: 'block', md: 'none' },
      }}
      elevation={3}
    >
      <BottomNavigation
        value={getCurrentValue()}
        onChange={handleChange}
        showLabels
        sx={{
          backgroundColor: '#ffffff',
          '& .MuiBottomNavigationAction-root': {
            color: 'text.secondary',
            minWidth: '60px',
            padding: '6px 12px 8px',
            '&.Mui-selected': {
              color: 'primary.main',
            },
          },
        }}
      >
        <BottomNavigationAction
          label="Home"
          value="home"
          icon={<Home />}
        />
        {user?.role === 'driver' && (
          <BottomNavigationAction
            label="Dashboard"
            value="dashboard"
            icon={<LocalTaxi />}
          />
        )}
        <BottomNavigationAction
          label="History"
          value="history"
          icon={<History />}
        />
        <BottomNavigationAction
          label="Notifications"
          value="notifications"
          icon={
            <Badge badgeContent={unreadCount} color="error">
              <Notifications />
            </Badge>
          }
        />
        <BottomNavigationAction
          label="Profile"
          value="profile"
          icon={<Person />}
        />
      </BottomNavigation>
    </Paper>
  );
};

