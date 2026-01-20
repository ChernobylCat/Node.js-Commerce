import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import Stripe from 'stripe';
import { logger } from '../utils/logger';
import { sendError } from '../utils/response';
import { ErrorCodes } from '../types';
import { config } from '../config';

// Custom application error class
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly code: string;
    public readonly isOperational: boolean;
    public readonly details?: unknown;

    constructor(
        statusCode: number,
        code: string,
        message: string,
        isOperational = true,
        details?: unknown
    ) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.isOperational = isOperational;
        this.details = details;

        Error.captureStackTrace(this, this.constructor);
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

// Global error handler middleware
export const errorHandler: ErrorRequestHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void => {
    // Log error
    logger.error({
        error: err.message,
        stack: err.stack,
        name: err.name,
    });

    // Handle AppError (our custom errors)
    if (err instanceof AppError) {
        sendError(res, err.statusCode, err.code, err.message, err.details);
        return;
    }

    // Handle Zod validation errors
    if (err instanceof ZodError) {
        const details = err.errors.map((e) => ({
            path: e.path.join('.'),
            message: e.message,
        }));
        sendError(res, 400, ErrorCodes.VALIDATION_ERROR, 'Validation failed', details);
        return;
    }

    // Handle Prisma errors
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
        switch (err.code) {
            case 'P2002':
                sendError(res, 409, ErrorCodes.ALREADY_EXISTS, 'Resource already exists');
                return;
            case 'P2025':
                sendError(res, 404, ErrorCodes.NOT_FOUND, 'Resource not found');
                return;
            default:
                sendError(res, 500, ErrorCodes.DATABASE_ERROR, 'Database error occurred');
                return;
        }
    }

    // Handle Stripe errors
    if (err instanceof Stripe.errors.StripeError) {
        const statusCode = err.statusCode || 400;
        sendError(res, statusCode, ErrorCodes.STRIPE_ERROR, err.message);
        return;
    }

    // Handle JWT errors
    if (err.name === 'JsonWebTokenError') {
        sendError(res, 401, ErrorCodes.TOKEN_INVALID, 'Invalid token');
        return;
    }

    if (err.name === 'TokenExpiredError') {
        sendError(res, 401, ErrorCodes.TOKEN_EXPIRED, 'Token expired');
        return;
    }

    // Generic error response (hide details in production)
    const message =
        config.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message;

    sendError(res, 500, ErrorCodes.INTERNAL_ERROR, message);
};

// Not found handler
export const notFoundHandler = (req: Request, res: Response): void => {
    sendError(res, 404, ErrorCodes.NOT_FOUND, `Route ${req.method} ${req.path} not found`);
};

// Async handler wrapper to catch errors in async route handlers
export const asyncHandler = <T>(
    fn: (req: Request, res: Response, next: NextFunction) => Promise<T>
) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
