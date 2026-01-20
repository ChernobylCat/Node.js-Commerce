import { Response } from 'express';

// Standard API response structure
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    message?: string;
    error?: {
        code: string;
        message: string;
        details?: unknown;
    };
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// Success response helper
export const sendSuccess = <T>(
    res: Response,
    data: T,
    message?: string,
    statusCode = 200
): Response => {
    const response: ApiResponse<T> = {
        success: true,
        data,
        message,
    };
    return res.status(statusCode).json(response);
};

// Paginated response helper
export const sendPaginated = <T>(
    res: Response,
    data: T[],
    pagination: { page: number; limit: number; total: number },
    message?: string
): Response => {
    const response: ApiResponse<T[]> = {
        success: true,
        data,
        message,
        pagination: {
            ...pagination,
            totalPages: Math.ceil(pagination.total / pagination.limit),
        },
    };
    return res.status(200).json(response);
};

// Error response helper
export const sendError = (
    res: Response,
    statusCode: number,
    code: string,
    message: string,
    details?: unknown
): Response => {
    const response: ApiResponse = {
        success: false,
        error: {
            code,
            message,
            details,
        },
    };
    return res.status(statusCode).json(response);
};
