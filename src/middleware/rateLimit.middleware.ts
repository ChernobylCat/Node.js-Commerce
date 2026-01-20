import rateLimit from 'express-rate-limit';
import { config } from '../config';
import { sendError } from '../utils/response';
import { ErrorCodes } from '../types';

// General API rate limiter
export const apiLimiter = rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX_REQUESTS,
    message: 'Too many requests, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
        sendError(res, 429, ErrorCodes.INTERNAL_ERROR, 'Too many requests, please try again later');
    },
});

// Stricter rate limiter for auth endpoints
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 requests per window
    message: 'Too many authentication attempts, please try again later',
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // Don't count successful logins
    handler: (_req, res) => {
        sendError(
            res,
            429,
            ErrorCodes.INTERNAL_ERROR,
            'Too many authentication attempts, please try again later'
        );
    },
});

// Webhook rate limiter (more permissive for Stripe)
export const webhookLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 1000, // Stripe can send many webhooks
    standardHeaders: true,
    legacyHeaders: false,
});
