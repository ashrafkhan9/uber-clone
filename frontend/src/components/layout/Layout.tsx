import React, { ReactNode } from 'react';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import { Header } from './Header';
import { BottomNav } from './BottomNav';

interface LayoutProps {
  children: ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <>
      <Header />
      <Box 
        sx={{ 
          minHeight: 'calc(100vh - 64px)',
          paddingBottom: isMobile ? '70px' : 0, // Space for bottom nav on mobile
        }}
      >
        {children}
      </Box>
      <BottomNav />
    </>
  );
};



