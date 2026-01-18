import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Container,
  Grid,
  Card,
  CardContent,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import {
  AttachMoney,
  TrendingUp,
  LocalTaxi,
  CalendarToday,
  AccountBalanceWallet,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { useRideHistory } from '../../hooks/useRide';
import { Loading } from '../../components/common/Loading';
import { Ride } from '../../types';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export const DriverEarnings: React.FC = () => {
  const { user } = useAuth();
  const { data: rideHistoryData, isLoading } = useRideHistory();
  const [tabValue, setTabValue] = useState(0);

  const rides: Ride[] = rideHistoryData?.data || [];
  const completedRides = rides.filter((r) => r.status === 'completed');

  // Calculate earnings
  const totalEarnings = completedRides.reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);
  const todayEarnings = completedRides
    .filter((ride) => {
      const rideDate = new Date(ride.createdAt);
      const today = new Date();
      return (
        rideDate.getDate() === today.getDate() &&
        rideDate.getMonth() === today.getMonth() &&
        rideDate.getFullYear() === today.getFullYear()
      );
    })
    .reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);

  const thisWeekEarnings = completedRides
    .filter((ride) => {
      const rideDate = new Date(ride.createdAt);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return rideDate >= weekAgo;
    })
    .reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);

  const thisMonthEarnings = completedRides
    .filter((ride) => {
      const rideDate = new Date(ride.createdAt);
      const today = new Date();
      return rideDate.getMonth() === today.getMonth() && rideDate.getFullYear() === today.getFullYear();
    })
    .reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Prepare data for charts
  const getDailyEarningsData = () => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date;
    });

    return last7Days.map((date) => {
      const dayEarnings = completedRides
        .filter((ride) => {
          const rideDate = new Date(ride.createdAt);
          return (
            rideDate.getDate() === date.getDate() &&
            rideDate.getMonth() === date.getMonth() &&
            rideDate.getFullYear() === date.getFullYear()
          );
        })
        .reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);

      return {
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        earnings: dayEarnings,
        rides: completedRides.filter((ride) => {
          const rideDate = new Date(ride.createdAt);
          return (
            rideDate.getDate() === date.getDate() &&
            rideDate.getMonth() === date.getMonth() &&
            rideDate.getFullYear() === date.getFullYear()
          );
        }).length,
      };
    });
  };

  const getMonthlyEarningsData = () => {
    const last6Months = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - i));
      return date;
    });

    return last6Months.map((date) => {
      const monthEarnings = completedRides
        .filter((ride) => {
          const rideDate = new Date(ride.createdAt);
          return (
            rideDate.getMonth() === date.getMonth() &&
            rideDate.getFullYear() === date.getFullYear()
          );
        })
        .reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);

      return {
        month: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        earnings: monthEarnings,
      };
    });
  };

  const dailyData = getDailyEarningsData();
  const monthlyData = getMonthlyEarningsData();

  if (isLoading) {
    return <Loading />;
  }

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Box sx={{ pt: 4, pb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <AttachMoney sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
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
                Earnings Dashboard
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
                Track your earnings and ride statistics
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Earnings Summary Cards */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card
              sx={{
                background: 'linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%)',
                border: '1px solid #ffc107',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <AccountBalanceWallet sx={{ color: '#f57c00', fontSize: 28 }} />
                  <Typography variant="caption" color="text.secondary">
                    Total Earnings
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#f57c00' }}>
                  ${totalEarnings.toFixed(2)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {completedRides.length} completed rides
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card
              sx={{
                background: 'linear-gradient(135deg, #d4edda 0%, #c3e6cb 100%)',
                border: '1px solid #1DB954',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <CalendarToday sx={{ color: '#1DB954', fontSize: 28 }} />
                  <Typography variant="caption" color="text.secondary">
                    Today
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#1DB954' }}>
                  ${todayEarnings.toFixed(2)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {completedRides.filter((ride) => {
                    const rideDate = new Date(ride.createdAt);
                    const today = new Date();
                    return (
                      rideDate.getDate() === today.getDate() &&
                      rideDate.getMonth() === today.getMonth() &&
                      rideDate.getFullYear() === today.getFullYear()
                    );
                  }).length}{' '}
                  rides today
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card
              sx={{
                background: 'linear-gradient(135deg, #d1ecf1 0%, #bee5eb 100%)',
                border: '1px solid #17a2b8',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <TrendingUp sx={{ color: '#17a2b8', fontSize: 28 }} />
                  <Typography variant="caption" color="text.secondary">
                    This Week
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#17a2b8' }}>
                  ${thisWeekEarnings.toFixed(2)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Last 7 days
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card
              sx={{
                background: 'linear-gradient(135deg, #e7d5ff 0%, #d4b3ff 100%)',
                border: '1px solid #9c27b0',
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <LocalTaxi sx={{ color: '#9c27b0', fontSize: 28 }} />
                  <Typography variant="caption" color="text.secondary">
                    This Month
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#9c27b0' }}>
                  ${thisMonthEarnings.toFixed(2)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Current month
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Charts Section */}
        {completedRides.length > 0 && (
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={8}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  background: 'white',
                  borderRadius: 4,
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Earnings Trend (Last 7 Days)
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                    <Legend />
                    <Line type="monotone" dataKey="earnings" stroke="#1DB954" strokeWidth={2} name="Earnings ($)" />
                  </LineChart>
                </ResponsiveContainer>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  background: 'white',
                  borderRadius: 4,
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Rides (Last 7 Days)
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="rides" fill="#17a2b8" name="Rides" />
                  </BarChart>
                </ResponsiveContainer>
              </Paper>
            </Grid>
            <Grid item xs={12}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  background: 'white',
                  borderRadius: 4,
                  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                  Monthly Earnings (Last 6 Months)
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
                    <Legend />
                    <Bar dataKey="earnings" fill="#9c27b0" name="Earnings ($)" />
                  </BarChart>
                </ResponsiveContainer>
              </Paper>
            </Grid>
          </Grid>
        )}

        {/* Earnings Details */}
        <Paper
          elevation={0}
          sx={{
            p: 4,
            background: 'white',
            borderRadius: 4,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
          }}
        >
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            sx={{
              borderBottom: 1,
              borderColor: 'divider',
              mb: 2,
            }}
          >
            <Tab label="All Earnings" />
            <Tab label="Today" />
            <Tab label="This Week" />
            <Tab label="This Month" />
          </Tabs>

          <TabPanel value={tabValue} index={0}>
            {completedRides.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <LocalTaxi sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No earnings yet
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Complete rides to start earning!
                </Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Ride ID</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Distance</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Duration</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        Earnings
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {completedRides.map((ride) => (
                      <TableRow key={ride.id} hover>
                        <TableCell>{formatDate(ride.createdAt)}</TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                            #{ride.id.slice(-8).toUpperCase()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {ride.distance ? `${Number(ride.distance).toFixed(2)} km` : 'N/A'}
                        </TableCell>
                        <TableCell>
                          {ride.duration ? `${Math.round(Number(ride.duration) / 60)} min` : 'N/A'}
                        </TableCell>
                        <TableCell align="right">
                          <Chip
                            label={`$${Number(ride.fare || 0).toFixed(2)}`}
                            color="success"
                            sx={{ fontWeight: 600 }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            {completedRides.filter((ride) => {
              const rideDate = new Date(ride.createdAt);
              const today = new Date();
              return (
                rideDate.getDate() === today.getDate() &&
                rideDate.getMonth() === today.getMonth() &&
                rideDate.getFullYear() === today.getFullYear()
              );
            }).length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <CalendarToday sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No rides today
                </Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Time</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Ride ID</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Distance</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        Earnings
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {completedRides
                      .filter((ride) => {
                        const rideDate = new Date(ride.createdAt);
                        const today = new Date();
                        return (
                          rideDate.getDate() === today.getDate() &&
                          rideDate.getMonth() === today.getMonth() &&
                          rideDate.getFullYear() === today.getFullYear()
                        );
                      })
                      .map((ride) => (
                        <TableRow key={ride.id} hover>
                          <TableCell>
                            {new Date(ride.createdAt).toLocaleTimeString('en-US', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                              #{ride.id.slice(-8).toUpperCase()}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {ride.distance ? `${Number(ride.distance).toFixed(2)} km` : 'N/A'}
                          </TableCell>
                          <TableCell align="right">
                            <Chip
                              label={`$${Number(ride.fare || 0).toFixed(2)}`}
                              color="success"
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            {completedRides.filter((ride) => {
              const rideDate = new Date(ride.createdAt);
              const weekAgo = new Date();
              weekAgo.setDate(weekAgo.getDate() - 7);
              return rideDate >= weekAgo;
            }).length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <TrendingUp sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No rides this week
                </Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Ride ID</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Distance</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        Earnings
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {completedRides
                      .filter((ride) => {
                        const rideDate = new Date(ride.createdAt);
                        const weekAgo = new Date();
                        weekAgo.setDate(weekAgo.getDate() - 7);
                        return rideDate >= weekAgo;
                      })
                      .map((ride) => (
                        <TableRow key={ride.id} hover>
                          <TableCell>{formatDate(ride.createdAt)}</TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                              #{ride.id.slice(-8).toUpperCase()}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {ride.distance ? `${Number(ride.distance).toFixed(2)} km` : 'N/A'}
                          </TableCell>
                          <TableCell align="right">
                            <Chip
                              label={`$${Number(ride.fare || 0).toFixed(2)}`}
                              color="success"
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            {completedRides.filter((ride) => {
              const rideDate = new Date(ride.createdAt);
              const today = new Date();
              return rideDate.getMonth() === today.getMonth() && rideDate.getFullYear() === today.getFullYear();
            }).length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <LocalTaxi sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                  No rides this month
                </Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Ride ID</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Distance</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>
                        Earnings
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {completedRides
                      .filter((ride) => {
                        const rideDate = new Date(ride.createdAt);
                        const today = new Date();
                        return rideDate.getMonth() === today.getMonth() && rideDate.getFullYear() === today.getFullYear();
                      })
                      .map((ride) => (
                        <TableRow key={ride.id} hover>
                          <TableCell>{formatDate(ride.createdAt)}</TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                              #{ride.id.slice(-8).toUpperCase()}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {ride.distance ? `${Number(ride.distance).toFixed(2)} km` : 'N/A'}
                          </TableCell>
                          <TableCell align="right">
                            <Chip
                              label={`$${Number(ride.fare || 0).toFixed(2)}`}
                              color="success"
                              sx={{ fontWeight: 600 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </TabPanel>
        </Paper>
      </Container>
    </Box>
  );
};

