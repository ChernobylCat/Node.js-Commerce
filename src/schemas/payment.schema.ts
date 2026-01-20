import { z } from 'zod';

// Checkout session schema
export const createCheckoutSchema = z.object({
    priceId: z.string().min(1, 'Price ID is required'),
    quantity: z.number().int().positive().default(1),
    mode: z.enum(['subscription', 'payment']).default('subscription'),
});

// Payment intent schema (for one-time payments)
export const createPaymentIntentSchema = z.object({
    amount: z.number().int().positive('Amount must be a positive integer (in cents)'),
    currency: z.string().length(3).default('usd'),
    description: z.string().max(500).optional(),
});

// Cancel subscription schema
export const cancelSubscriptionSchema = z.object({
    subscriptionId: z.string().min(1, 'Subscription ID is required'),
    cancelImmediately: z.boolean().default(false),
});

// Price ID param schema
export const priceIdParamSchema = z.object({
    priceId: z.string().min(1),
});

// Subscription ID param schema
export const subscriptionIdParamSchema = z.object({
    subscriptionId: z.string().uuid('Invalid subscription ID'),
});

// Pagination query schema
export const paginationSchema = z.object({
    page: z.string().default('1').transform(Number).pipe(z.number().int().positive()),
    limit: z.string().default('10').transform(Number).pipe(z.number().int().min(1).max(100)),
});

// Types
export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
export type CreatePaymentIntentInput = z.infer<typeof createPaymentIntentSchema>;
export type CancelSubscriptionInput = z.infer<typeof cancelSubscriptionSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
