import Stripe from 'stripe';
import { config } from './index';

// Initialize Stripe with TypeScript types
export const stripe = new Stripe(config.STRIPE_SECRET_KEY, {
    apiVersion: '2024-06-20',
    typescript: true,
});

// Stripe configuration constants
export const stripeConfig = {
    webhookSecret: config.STRIPE_WEBHOOK_SECRET,
    successUrl: config.STRIPE_SUCCESS_URL,
    cancelUrl: config.STRIPE_CANCEL_URL,
} as const;
