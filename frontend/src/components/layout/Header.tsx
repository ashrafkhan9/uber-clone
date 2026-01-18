import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box, Badge, IconButton, Menu, MenuItem, useMediaQuery, useTheme } from '@mui/material';
import { History, Notifications, Settings, AttachMoney, Menu as MenuIcon, AccountCircle } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '../../services/api/notifications';

export const Header: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [mobileMenuAnchor, setMobileMenuAnchor] = React.useState<null | HTMLElement>(null);

  const { data: unreadCountData } = useQuery({
    queryKey: ['notifications', 'unread-count', user?.id],
    queryFn: () => notificationsApi.getUnreadCount(user?.id || ''),
    enabled: !!user?.id && isAuthenticated,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const unreadCount = unreadCountData?.data?.count || 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleMobileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMobileMenuAnchor(event.currentTarget);
  };

  const handleMobileMenuClose = () => {
    setMobileMenuAnchor(null);
  };

  return (
    <AppBar 
      position="static" 
      sx={{ 
        background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
        boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
      }}
    >
      <Toolbar sx={{ minHeight: { xs: '56px', sm: '64px' } }}>
        <Typography 
          variant="h6" 
          component="div" 
          sx={{ 
            flexGrow: 1, 
            cursor: 'pointer',
            fontSize: { xs: '1rem', sm: '1.25rem' },
            fontWeight: 700,
          }} 
          onClick={() => navigate('/')}
        >
          Uber Clone
        </Typography>
        {isAuthenticated ? (
          <>
            {/* Desktop Navigation */}
            <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 1, alignItems: 'center' }}>
              <Typography variant="body2" sx={{ mr: 1, display: { xs: 'none', lg: 'block' } }}>
                {user?.name}
              </Typography>
              
              <IconButton
                color="inherit"
                onClick={() => navigate('/notifications')}
                sx={{ position: 'relative' }}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <Notifications />
                </Badge>
              </IconButton>

              <Button
                color="inherit"
                startIcon={<History />}
                onClick={() => navigate('/rides/history')}
                sx={{ display: { xs: 'none', lg: 'flex' } }}
              >
                History
              </Button>

              {user?.role === 'driver' && (
                <>
                  <Button 
                    color="inherit" 
                    onClick={() => navigate('/driver/dashboard')}
                    sx={{ display: { xs: 'none', lg: 'block' } }}
                  >
                    Dashboard
                  </Button>
                  <Button
                    color="inherit"
                    startIcon={<AttachMoney />}
                    onClick={() => navigate('/driver/earnings')}
                    sx={{ display: { xs: 'none', lg: 'flex' } }}
                  >
                    Earnings
                  </Button>
                </>
              )}

              <IconButton
                color="inherit"
                onClick={handleMenuOpen}
              >
                <Settings />
              </IconButton>

              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
              >
                <MenuItem onClick={() => { navigate('/profile'); handleMenuClose(); }}>
                  Profile
                </MenuItem>
                <MenuItem onClick={() => { navigate('/settings'); handleMenuClose(); }}>
                  Settings
                </MenuItem>
                <MenuItem onClick={() => { navigate('/settings/payments'); handleMenuClose(); }}>
                  Payment Methods
                </MenuItem>
                {user?.role === 'driver' && (
                  <MenuItem onClick={() => { navigate('/driver/earnings'); handleMenuClose(); }}>
                    Earnings
                  </MenuItem>
                )}
                <MenuItem onClick={() => { handleLogout(); handleMenuClose(); }}>
                  Logout
                </MenuItem>
              </Menu>
            </Box>

            {/* Mobile Navigation - Hamburger Menu */}
            <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1 }}>
              <IconButton
                color="inherit"
                onClick={() => navigate('/notifications')}
                sx={{ position: 'relative' }}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <Notifications />
                </Badge>
              </IconButton>
              
              <IconButton
                color="inherit"
                onClick={handleMobileMenuOpen}
                size="large"
              >
                <MenuIcon />
              </IconButton>

              <Menu
                anchorEl={mobileMenuAnchor}
                open={Boolean(mobileMenuAnchor)}
                onClose={handleMobileMenuClose}
                PaperProps={{
                  sx: {
                    width: '280px',
                    mt: 1,
                  },
                }}
              >
                <MenuItem onClick={() => { navigate('/profile'); handleMobileMenuClose(); }}>
                  <AccountCircle sx={{ mr: 2 }} />
                  Profile
                </MenuItem>
                {user?.role === 'driver' && (
                  <MenuItem onClick={() => { navigate('/driver/dashboard'); handleMobileMenuClose(); }}>
                    <AttachMoney sx={{ mr: 2 }} />
                    Dashboard
                  </MenuItem>
                )}
                <MenuItem onClick={() => { navigate('/rides/history'); handleMobileMenuClose(); }}>
                  <History sx={{ mr: 2 }} />
                  History
                </MenuItem>
                {user?.role === 'driver' && (
                  <MenuItem onClick={() => { navigate('/driver/earnings'); handleMobileMenuClose(); }}>
                    <AttachMoney sx={{ mr: 2 }} />
                    Earnings
                  </MenuItem>
                )}
                <MenuItem onClick={() => { navigate('/settings'); handleMobileMenuClose(); }}>
                  <Settings sx={{ mr: 2 }} />
                  Settings
                </MenuItem>
                <MenuItem onClick={() => { navigate('/settings/payments'); handleMobileMenuClose(); }}>
                  <AttachMoney sx={{ mr: 2 }} />
                  Payment Methods
                </MenuItem>
                <MenuItem onClick={() => { handleLogout(); handleMobileMenuClose(); }}>
                  Logout
                </MenuItem>
              </Menu>
            </Box>
          </>
        ) : (
          <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 1 } }}>
            <Button 
              color="inherit" 
              onClick={() => navigate('/login')}
              size={isMobile ? 'small' : 'medium'}
            >
              Login
            </Button>
            <Button 
              color="inherit" 
              onClick={() => navigate('/register')}
              size={isMobile ? 'small' : 'medium'}
            >
              Register
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
};



