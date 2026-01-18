import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  Button,
  Container,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  Divider,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  CreditCard,
  Add,
  Delete,
  CheckCircle,
  Close,
  Warning,
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import { paymentsApi } from '../../services/api/payments';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loading } from '../../components/common/Loading';
import { StripeAddCardForm } from '../../components/payment/StripeAddCardForm';

export const PaymentMethods: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [paymentType, setPaymentType] = useState('card');
  const [lastFour, setLastFour] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [error, setError] = useState('');
  const [stripePaymentMethodId, setStripePaymentMethodId] = useState<string | null>(null);
  const [stripeProcessing, setStripeProcessing] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [methodToDelete, setMethodToDelete] = useState<any | null>(null);

  const { data: paymentMethodsData, isLoading } = useQuery({
    queryKey: ['payment-methods', user?.id],
    queryFn: () => paymentsApi.getPaymentMethods(user?.id || ''),
    enabled: !!user?.id,
  });

  const addPaymentMethodMutation = useMutation({
    mutationFn: (data: { userId: string; type: string; lastFour?: string; isDefault: boolean }) =>
      paymentsApi.addPaymentMethod(data.userId, data.type, data.lastFour, data.isDefault),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods', user?.id] });
      handleCloseDialog();
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to add payment method');
    },
  });

  const deletePaymentMethodMutation = useMutation({
    mutationFn: (methodId: string) => paymentsApi.deletePaymentMethod(methodId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-methods', user?.id] });
      setDeleteDialogOpen(false);
      setMethodToDelete(null);
    },
    onError: (err: any) => {
      setError(err.response?.data?.error || 'Failed to delete payment method');
      setDeleteDialogOpen(false);
    },
  });

  const paymentMethods = paymentMethodsData?.data || [];

  const handleOpenDialog = () => {
    setOpenDialog(true);
    setError('');
    setPaymentType('card');
    setLastFour('');
    setIsDefault(false);
    setStripePaymentMethodId(null);
    setStripeProcessing(false);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setError('');
    setPaymentType('card');
    setLastFour('');
    setIsDefault(false);
    setStripePaymentMethodId(null);
    setStripeProcessing(false);
  };

  const handleSubmit = () => {
    if (!user?.id) return;

    // For Stripe cards, we need the payment method ID
    if (paymentType === 'card') {
      const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
      if (stripeKey && !stripePaymentMethodId) {
        setError('Please complete the card payment form');
        return;
      }
      // If Stripe is not configured, fall back to manual entry
      if (!stripeKey && (!lastFour || lastFour.length !== 4)) {
        setError('Please enter last 4 digits of your card');
        return;
      }
    }

    addPaymentMethodMutation.mutate({
      userId: user.id,
      type: paymentType,
      lastFour: paymentType === 'card' ? (lastFour || '****') : undefined,
      isDefault: isDefault || paymentMethods.length === 0, // First method is default
    });
  };

  const handleStripeSuccess = (paymentMethodId: string) => {
    setStripePaymentMethodId(paymentMethodId);
    setStripeProcessing(false);
    // Extract last 4 from payment method if possible, or use placeholder
    setLastFour('****');
  };

  const handleStripeError = (errorMsg: string) => {
    setError(errorMsg);
    setStripeProcessing(false);
  };

  const getPaymentIcon = (type: string) => {
    switch (type) {
      case 'card':
        return <CreditCard />;
      case 'paypal':
        return '💳';
      case 'cash':
        return '💵';
      default:
        return <CreditCard />;
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)', pb: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Box sx={{ pt: 4, pb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <CreditCard sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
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
                  Payment Methods
                </Typography>
                <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400 }}>
                  Manage your payment methods
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleOpenDialog}
              sx={{
                background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
                },
              }}
            >
              Add Payment Method
            </Button>
          </Box>
        </Box>

        {isLoading ? (
          <Loading />
        ) : (
          <Grid container spacing={3}>
            {paymentMethods.length === 0 ? (
              <Grid item xs={12}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 6,
                    textAlign: 'center',
                    background: 'white',
                    borderRadius: 4,
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
                  }}
                >
                  <CreditCard sx={{ fontSize: 64, color: '#9e9e9e', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" sx={{ mb: 1 }}>
                    No payment methods
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Add a payment method to get started
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={handleOpenDialog}
                  >
                    Add Payment Method
                  </Button>
                </Paper>
              </Grid>
            ) : (
              paymentMethods.map((method: any) => (
                <Grid item xs={12} sm={6} md={4} key={method.id}>
                  <Card
                    sx={{
                      border: method.is_default ? '2px solid #1DB954' : '1px solid #e0e0e0',
                      background: method.is_default
                        ? 'linear-gradient(135deg, #ffffff 0%, #f0f8f4 100%)'
                        : 'white',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                        transform: 'translateY(-2px)',
                      },
                    }}
                  >
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {getPaymentIcon(method.type)}
                          <Typography variant="h6" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
                            {method.type}
                          </Typography>
                        </Box>
                        {method.is_default && (
                          <Chip
                            label="Default"
                            color="success"
                            size="small"
                            icon={<CheckCircle />}
                          />
                        )}
                      </Box>

                      {method.last_four && (
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                          •••• {method.last_four}
                        </Typography>
                      )}

                      <Divider sx={{ my: 2 }} />

                      <Box sx={{ display: 'flex', gap: 1 }}>
                        {!method.is_default && (
                          <Button
                            size="small"
                            variant="outlined"
                            fullWidth
                            onClick={() => {
                              // Set as default functionality
                              paymentsApi.addPaymentMethod(
                                user?.id || '',
                                method.type,
                                method.last_four,
                                true
                              ).then(() => {
                                queryClient.invalidateQueries({ queryKey: ['payment-methods', user?.id] });
                              });
                            }}
                          >
                            Set Default
                          </Button>
                        )}
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => {
                            setMethodToDelete(method);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Delete />
                        </IconButton>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))
            )}
          </Grid>
        )}

        {/* Payment History Section */}
        <Paper
          elevation={0}
          sx={{
            p: 4,
            mt: 4,
            background: 'white',
            borderRadius: 4,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 3 }}>
            Payment History
          </Typography>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body2" color="text.secondary">
              Payment history will appear here after you complete rides
            </Typography>
          </Box>
        </Paper>
      </Container>

      {/* Add Payment Method Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
          },
        }}
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Add Payment Method
            </Typography>
            <IconButton onClick={handleCloseDialog} size="small">
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <FormControl fullWidth sx={{ mb: 3 }}>
            <InputLabel>Payment Type</InputLabel>
            <Select
              value={paymentType}
              onChange={(e) => {
                setPaymentType(e.target.value);
                setStripePaymentMethodId(null);
                setLastFour('');
              }}
              label="Payment Type"
            >
              <MenuItem value="card">Credit/Debit Card (Stripe)</MenuItem>
              <MenuItem value="paypal">PayPal</MenuItem>
              <MenuItem value="cash">Cash</MenuItem>
            </Select>
          </FormControl>

          {paymentType === 'card' && import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ? (
            <Box sx={{ mb: 3 }}>
              <StripeAddCardForm
                onSuccess={(paymentMethodId, lastFourDigits) => {
                  setStripePaymentMethodId(paymentMethodId);
                  setLastFour(lastFourDigits);
                  setStripeProcessing(false);
                }}
                onError={(errorMsg) => {
                  setError(errorMsg);
                  setStripeProcessing(false);
                }}
              />
              {stripePaymentMethodId && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  ✓ Card verified successfully! Click "Add Payment Method" to save it.
                </Alert>
              )}
            </Box>
          ) : paymentType === 'card' ? (
            <TextField
              fullWidth
              label="Last 4 Digits"
              value={lastFour}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                setLastFour(value);
              }}
              placeholder="1234"
              sx={{ mb: 3 }}
              helperText="Enter the last 4 digits of your card (Stripe not configured)"
            />
          ) : null}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <input
              type="checkbox"
              id="default"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            <label htmlFor="default">
              <Typography variant="body2">Set as default payment method</Typography>
            </label>
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 3, pt: 2 }}>
          <Button onClick={handleCloseDialog} variant="outlined">
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            variant="contained"
            disabled={addPaymentMethodMutation.isPending || stripeProcessing || (paymentType === 'card' && import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY && !stripePaymentMethodId)}
            sx={{
              background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
              },
            }}
          >
            {addPaymentMethodMutation.isPending ? 'Adding...' : 'Add Payment Method'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setMethodToDelete(null);
        }}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Warning color="error" />
          Delete Payment Method?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Are you sure you want to delete this payment method?
            {methodToDelete?.is_default && (
              <Typography component="span" display="block" sx={{ mt: 1, color: 'warning.main', fontWeight: 500 }}>
                This is your default payment method. Another method will be set as default.
              </Typography>
            )}
            {methodToDelete && (
              <Typography component="span" display="block" sx={{ mt: 1, fontWeight: 500 }}>
                {methodToDelete.type === 'card' && methodToDelete.last_four
                  ? `Card ending in ${methodToDelete.last_four}`
                  : methodToDelete.type.charAt(0).toUpperCase() + methodToDelete.type.slice(1)}
              </Typography>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => {
              setDeleteDialogOpen(false);
              setMethodToDelete(null);
            }}
            disabled={deletePaymentMethodMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (methodToDelete?.id) {
                deletePaymentMethodMutation.mutate(methodToDelete.id);
              }
            }}
            color="error"
            variant="contained"
            disabled={deletePaymentMethodMutation.isPending}
            startIcon={deletePaymentMethodMutation.isPending ? <CircularProgress size={16} /> : <Delete />}
          >
            {deletePaymentMethodMutation.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

