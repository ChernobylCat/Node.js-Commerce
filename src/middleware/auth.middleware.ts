import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { prisma } from '../config/database';
import { AppError } from './error.middleware';
import { AuthenticatedRequest, JwtPayload, ErrorCodes } from '../types';

// Verify JWT and attach user to request
export const authenticate = async (
    req: Request,
    _res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'No token provided');
        }

        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = jwt.verify(token, config.JWT_SECRET) as JwtPayload;

        // Get user from database
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
        });

        if (!user) {
            throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'User not found');
        }

        if (!user.isActive) {
            throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'User account is deactivated');
        }

        // Attach user to request
        (req as AuthenticatedRequest).user = user;

        next();
    } catch (error) {
        if (error instanceof AppError) {
            next(error);
        } else if (error instanceof jwt.JsonWebTokenError) {
            next(new AppError(401, ErrorCodes.TOKEN_INVALID, 'Invalid token'));
        } else if (error instanceof jwt.TokenExpiredError) {
            next(new AppError(401, ErrorCodes.TOKEN_EXPIRED, 'Token has expired'));
        } else {
            next(error);
        }
    }
};

// Optional authentication - doesn't throw if no token
export const optionalAuth = async (
    req: Request,
    _res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, config.JWT_SECRET) as JwtPayload;

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
        });

        if (user && user.isActive) {
            (req as AuthenticatedRequest).user = user;
        }

        next();
    } catch {
        // Silently continue without authentication
        next();
    }
};
