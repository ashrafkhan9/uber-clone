# Stripe Payment Gateway Integration

## Setup Instructions

### 1. Get Stripe API Keys

1. Sign up for a Stripe account at https://stripe.com
2. Go to Developers > API keys
3. Copy your **Publishable key** (starts with `pk_test_` for test mode)
4. Copy your **Secret key** (starts with `sk_test_` for test mode)

### 2. Environment Variables

Add these to your `.env` file in the `services/payment-service` directory:

```env
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

### 3. Install Dependencies

```bash
cd services/payment-service
npm install stripe
```

### 4. Test Cards

Use these test card numbers for testing:

- **Success**: `4242 4242 4242 4242`
- **Decline**: `4000 0000 0000 0002`
- **Requires Authentication**: `4000 0025 0000 3155`

Use any future expiry date, any 3-digit CVC, and any postal code.

### 5. Webhook Setup (for production)

1. Install Stripe CLI: https://stripe.com/docs/stripe-cli
2. Login: `stripe login`
3. Forward webhooks: `stripe listen --forward-to localhost:3004/api/payments/webhook`

## Features

- ✅ Secure card payment processing
- ✅ Payment method saving (for future use)
- ✅ Payment intents (two-step payment flow)
- ✅ Webhook handling for payment status updates
- ✅ Refund support
- ✅ Payment history tracking

