import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ThemeProvider as MUIThemeProvider, createTheme, Theme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { useAuth } from './AuthContext';
import { authApi } from '../services/api/auth';

interface ThemeContextType {
  darkMode: boolean;
  toggleDarkMode: () => void;
  theme: Theme;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#000000',
      light: '#333333',
      dark: '#000000',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#1DB954',
      light: '#1ed760',
      dark: '#1aa34a',
      contrastText: '#ffffff',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
    success: {
      main: '#1DB954',
      light: '#1ed760',
    },
    warning: {
      main: '#FFA500',
    },
    error: {
      main: '#E50914',
    },
    info: {
      main: '#0071EB',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h3: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      fontSize: '2.5rem',
      '@media (max-width:600px)': {
        fontSize: '1.75rem',
      },
    },
    h4: {
      fontWeight: 700,
      letterSpacing: '-0.02em',
      fontSize: '2rem',
      '@media (max-width:600px)': {
        fontSize: '1.5rem',
      },
    },
    h5: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      fontSize: '1.5rem',
      '@media (max-width:600px)': {
        fontSize: '1.25rem',
      },
    },
    h6: {
      fontWeight: 600,
      fontSize: '1.25rem',
      '@media (max-width:600px)': {
        fontSize: '1.1rem',
      },
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.02em',
      '@media (max-width:600px)': {
        fontSize: '0.875rem',
        padding: '8px 16px',
      },
    },
  },
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 960,
      lg: 1280,
      xl: 1920,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '10px 24px',
          boxShadow: 'none',
          minHeight: '44px',
          '@media (max-width:600px)': {
            padding: '10px 16px',
            minHeight: '48px',
          },
          '&:hover': {
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          },
        },
        contained: {
          background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
        },
        elevation3: {
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.12)',
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: '0 2px 12px rgba(0, 0, 0, 0.08)',
          transition: 'all 0.3s ease',
          '&:hover': {
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
            transform: 'translateY(-2px)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 12,
            '&:hover fieldset': {
              borderColor: '#000000',
            },
            '&.Mui-focused fieldset': {
              borderWidth: 2,
            },
          },
        },
      },
    },
  },
});

const darkTheme = createTheme({
  ...lightTheme,
  palette: {
    mode: 'dark',
    primary: {
      main: '#ffffff',
      light: '#e0e0e0',
      dark: '#ffffff',
      contrastText: '#000000',
    },
    secondary: {
      main: '#1DB954',
      light: '#1ed760',
      dark: '#1aa34a',
      contrastText: '#ffffff',
    },
    background: {
      default: '#121212',
      paper: '#1e1e1e',
    },
    text: {
      primary: '#ffffff',
      secondary: 'rgba(255, 255, 255, 0.7)',
    },
    success: {
      main: '#1DB954',
      light: '#1ed760',
    },
    warning: {
      main: '#FFA500',
    },
    error: {
      main: '#E50914',
    },
    info: {
      main: '#0071EB',
    },
  },
  components: {
    ...lightTheme.components,
    MuiButton: {
      styleOverrides: {
        ...lightTheme.components?.MuiButton?.styleOverrides,
        contained: {
          background: 'linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%)',
          color: '#000000',
          '&:hover': {
            background: 'linear-gradient(135deg, #f0f0f0 0%, #d0d0d0 100%)',
          },
        },
      },
    },
  },
});

export const ThemeContextProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [darkMode, setDarkMode] = useState(() => {
    // Load from localStorage first
    const saved = localStorage.getItem('darkMode');
    return saved === 'true';
  });

  // Load settings from backend when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      authApi.getSettings()
        .then((response) => {
          if (response.success && response.data) {
            setDarkMode(response.data.darkMode);
            localStorage.setItem('darkMode', String(response.data.darkMode));
          }
        })
        .catch((err) => {
          console.error('Failed to load settings:', err);
        });
    }
  }, [isAuthenticated, user]);

  const toggleDarkMode = async () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('darkMode', String(newMode));

    // Save to backend if authenticated
    if (isAuthenticated && user) {
      try {
        await authApi.updateSettings({ darkMode: newMode });
      } catch (err) {
        console.error('Failed to save dark mode setting:', err);
      }
    }
  };

  const theme = darkMode ? darkTheme : lightTheme;

  const value: ThemeContextType = {
    darkMode,
    toggleDarkMode,
    theme,
  };

  return (
    <ThemeContext.Provider value={value}>
      <MUIThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MUIThemeProvider>
    </ThemeContext.Provider>
  );
};

export const useThemeContext = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext must be used within ThemeContextProvider');
  }
  return context;
};

