import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import { CreditCard, Lock } from '@mui/icons-material';
import { loadStripe, StripeElementsOptions } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';

// Initialize Stripe
const stripePromise = loadStripe(
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || ''
);

interface StripeAddCardFormProps {
  onSuccess: (paymentMethodId: string, lastFour: string) => void;
  onError: (error: string) => void;
}

const AddCardForm: React.FC<StripeAddCardFormProps> = ({
  onSuccess,
  onError,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setError(null);

    const cardElement = elements.getElement(CardElement);

    if (!cardElement) {
      setError('Card element not found');
      setLoading(false);
      return;
    }

    try {
      // Create payment method without charging
      const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });

      if (pmError) {
        const errorMessage = pmError.message || 'Failed to add card';
        setError(errorMessage);
        onError(errorMessage);
        setLoading(false);
        return;
      }

      if (paymentMethod) {
        // Extract last 4 digits from payment method
        const lastFour = paymentMethod.card?.last4 || '****';
        onSuccess(paymentMethod.id, lastFour);
      }
    } catch (err: any) {
      const errorMessage = err.message || 'An error occurred';
      setError(errorMessage);
      onError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#424770',
        '::placeholder': {
          color: '#aab7c4',
        },
      },
      invalid: {
        color: '#9e2146',
      },
    },
  };

  return (
    <form onSubmit={handleSubmit}>
      <Box sx={{ mb: 3 }}>
        <Box
          sx={{
            p: 2,
            border: '1px solid #e0e0e0',
            borderRadius: 2,
            backgroundColor: '#fafafa',
          }}
        >
          <CardElement options={cardElementOptions} />
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <Lock sx={{ fontSize: 16, color: 'text.secondary' }} />
        <Typography variant="caption" color="text.secondary">
          Your card information is secure and encrypted
        </Typography>
      </Box>

      <Button
        type="submit"
        variant="contained"
        fullWidth
        disabled={!stripe || loading}
        size="large"
        sx={{
          py: 1.5,
          background: 'linear-gradient(135deg, #000000 0%, #333333 100%)',
          '&:hover': {
            background: 'linear-gradient(135deg, #1a1a1a 0%, #4a4a4a 100%)',
          },
        }}
        startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <CreditCard />}
      >
        {loading ? 'Verifying Card...' : 'Verify Card'}
      </Button>
    </form>
  );
};

export const StripeAddCardForm: React.FC<StripeAddCardFormProps> = (props) => {
  const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

  if (!stripePublishableKey) {
    return (
      <Alert severity="warning">
        Stripe is not configured. Please add VITE_STRIPE_PUBLISHABLE_KEY to your .env file.
      </Alert>
    );
  }

  const options: StripeElementsOptions = {
    appearance: {
      theme: 'stripe',
      variables: {
        colorPrimary: '#000000',
        colorBackground: '#ffffff',
        colorText: '#424770',
        colorDanger: '#df1b41',
        fontFamily: 'system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '8px',
      },
    },
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <CreditCard sx={{ fontSize: 20, color: 'primary.main' }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Add Card Securely
        </Typography>
      </Box>

      <Elements stripe={stripePromise} options={options}>
        <AddCardForm {...props} />
      </Elements>
    </Box>
  );
};

