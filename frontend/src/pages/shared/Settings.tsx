import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Container,
  Grid,
  Card,
  CardContent,
  Switch,
  FormControlLabel,
  Divider,
  Button,
  TextField,
  Alert,
} from '@mui/material';
import {
  Settings as SettingsIcon,
  Notifications,
  Security,
  Language,
  DarkMode,
  Email,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { authApi } from '../../services/api/auth';
import { useThemeContext } from '../../context/ThemeContext';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { darkMode, toggleDarkMode } = useThemeContext();
  const queryClient = useQueryClient();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [language, setLanguage] = useState('en');
  const [successMessage, setSuccessMessage] = useState('');
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');

  // Load settings from backend
  const { data: settingsData } = useQuery({
    queryKey: ['user', 'settings'],
    queryFn: () => authApi.getSettings(),
    enabled: !!user,
  });

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    if (settingsData?.data) {
      setNotificationsEnabled(settingsData.data.notificationsEnabled ?? true);
      setEmailNotifications(settingsData.data.emailNotifications ?? true);
      setPushNotifications(settingsData.data.pushNotifications ?? true);
      setLanguage(settingsData.data.language || 'en');
    }
  }, [settingsData]);

  const updateSettingsMutation = useMutation({
    mutationFn: (data: {
      darkMode?: boolean;
      language?: string;
      notificationsEnabled?: boolean;
      emailNotifications?: boolean;
      pushNotifications?: boolean;
    }) => authApi.updateSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'settings'] });
      setSuccessMessage('Settings saved successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: { name?: string; phone?: string }) => authApi.updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'profile'] });
      setSuccessMessage('Profile updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
  });

  const handleSaveSettings = () => {
    updateSettingsMutation.mutate({
      notificationsEnabled,
      emailNotifications,
      pushNotifications,
      language,
    });
  };

  const handleDarkModeToggle = () => {
    toggleDarkMode();
    updateSettingsMutation.mutate({ darkMode: !darkMode });
  };

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Box sx={{ pt: 4, pb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <SettingsIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
            <Box>
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 700,
                  background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Settings
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
                Manage your account settings and preferences
              </Typography>
            </Box>
          </Box>
        </Box>

        {successMessage && (
          <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setSuccessMessage('')}>
            {successMessage}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Profile Settings */}
          <Grid item xs={12} md={6}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                background: 'white',
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Security sx={{ fontSize: 28, color: 'primary.main', mr: 2 }} />
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Profile Settings
                </Typography>
              </Box>

              <TextField
                fullWidth
                label="Name"
                value={name}
                sx={{ mb: 2 }}
                onChange={(e) => setName(e.target.value)}
              />

              <TextField
                fullWidth
                label="Phone"
                value={phone}
                sx={{ mb: 2 }}
                onChange={(e) => setPhone(e.target.value)}
              />

              <TextField
                fullWidth
                label="Email"
                type="email"
                value={user?.email || ''}
                disabled
                sx={{ mb: 2 }}
                helperText="Email cannot be changed"
              />

              <Button
                variant="contained"
                fullWidth
                onClick={() => {
                  updateProfileMutation.mutate({
                    name,
                    phone,
                  });
                }}
                disabled={updateProfileMutation.isPending}
                sx={{
                  mt: 2,
                  background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
                  },
                }}
              >
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </Paper>
          </Grid>

          {/* Notification Settings */}
          <Grid item xs={12} md={6}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                background: 'white',
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Notifications sx={{ fontSize: 28, color: 'primary.main', mr: 2 }} />
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Notifications
                </Typography>
              </Box>

              <FormControlLabel
                control={
                  <Switch
                    checked={notificationsEnabled}
                    onChange={(e) => setNotificationsEnabled(e.target.checked)}
                    color="primary"
                  />
                }
                label="Enable Notifications"
                sx={{ mb: 2, display: 'block' }}
              />

              <Divider sx={{ my: 2 }} />

              <FormControlLabel
                control={
                  <Switch
                    checked={emailNotifications}
                    onChange={(e) => setEmailNotifications(e.target.checked)}
                    disabled={!notificationsEnabled}
                    color="primary"
                  />
                }
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Email sx={{ fontSize: 20 }} />
                    <Typography>Email Notifications</Typography>
                  </Box>
                }
                sx={{ mb: 2, display: 'block' }}
              />

              <FormControlLabel
                control={
                  <Switch
                    checked={pushNotifications}
                    onChange={(e) => setPushNotifications(e.target.checked)}
                    disabled={!notificationsEnabled}
                    color="primary"
                  />
                }
                label="Push Notifications"
                sx={{ mb: 2, display: 'block' }}
              />

              <Button
                variant="contained"
                fullWidth
                onClick={handleSaveSettings}
                sx={{
                  mt: 2,
                  background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
                  },
                }}
              >
                Save Settings
              </Button>
            </Paper>
          </Grid>

          {/* Preferences */}
          <Grid item xs={12} md={6}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                background: 'white',
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Language sx={{ fontSize: 28, color: 'primary.main', mr: 2 }} />
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                  Preferences
                </Typography>
              </Box>

              <FormControlLabel
                control={
                  <Switch
                    checked={darkMode}
                    onChange={handleDarkModeToggle}
                    color="primary"
                  />
                }
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <DarkMode sx={{ fontSize: 20 }} />
                    <Typography>Dark Mode</Typography>
                  </Box>
                }
                sx={{ mb: 2, display: 'block' }}
              />

              <TextField
                fullWidth
                select
                label="Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                SelectProps={{
                  native: true,
                }}
                sx={{ mb: 2 }}
              >
                <option value="en">English</option>
                <option value="es">Spanish</option>
                <option value="fr">French</option>
                <option value="de">German</option>
              </TextField>

              <Button
                variant="contained"
                fullWidth
                onClick={handleSaveSettings}
                disabled={updateSettingsMutation.isPending}
                sx={{
                  mt: 2,
                  background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
                  },
                }}
              >
                {updateSettingsMutation.isPending ? 'Saving...' : 'Save Preferences'}
              </Button>
            </Paper>
          </Grid>

          {/* Account Actions */}
          <Grid item xs={12} md={6}>
            <Paper
              elevation={0}
              sx={{
                p: 4,
                background: 'white',
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>
                Account Actions
              </Typography>

              <Button
                variant="outlined"
                fullWidth
                sx={{ mb: 2 }}
                onClick={() => {
                  // Navigate to payment methods
                  window.location.href = '/settings/payments';
                }}
              >
                Manage Payment Methods
              </Button>

              <Button
                variant="outlined"
                fullWidth
                color="error"
                onClick={() => {
                  if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
                    // Handle account deletion
                    console.log('Delete account');
                  }
                }}
              >
                Delete Account
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

