import { Request } from 'express';
import { User } from '@prisma/client';

// Extend Express Request to include authenticated user
export interface AuthenticatedRequest extends Request {
    user: User;
}

// JWT Payload structure
export interface JwtPayload {
    userId: string;
    email: string;
    iat?: number;
    exp?: number;
}

// Stripe checkout session options
export interface CheckoutSessionOptions {
    priceId: string;
    userId: string;
    mode: 'subscription' | 'payment';
    quantity?: number;
    metadata?: Record<string, string>;
}

// Stripe payment intent options
export interface PaymentIntentOptions {
    amount: number;
    currency?: string;
    userId: string;
    description?: string;
    metadata?: Record<string, string>;
}

// Pagination parameters
export interface PaginationParams {
    page: number;
    limit: number;
    offset: number;
}

// Common error codes
export const ErrorCodes = {
    // Auth errors
    INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
    TOKEN_EXPIRED: 'TOKEN_EXPIRED',
    TOKEN_INVALID: 'TOKEN_INVALID',
    UNAUTHORIZED: 'UNAUTHORIZED',

    // Validation errors
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    INVALID_INPUT: 'INVALID_INPUT',

    // Resource errors
    NOT_FOUND: 'NOT_FOUND',
    ALREADY_EXISTS: 'ALREADY_EXISTS',

    // Stripe errors
    STRIPE_ERROR: 'STRIPE_ERROR',
    PAYMENT_FAILED: 'PAYMENT_FAILED',
    SUBSCRIPTION_ERROR: 'SUBSCRIPTION_ERROR',

    // Server errors
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    DATABASE_ERROR: 'DATABASE_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];
