import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '@prisma/client';
import { prisma } from '../config/database';
import { config } from '../config';
import { AppError } from '../middleware/error.middleware';
import { JwtPayload, ErrorCodes } from '../types';
import { RegisterInput, LoginInput } from '../schemas/auth.schema';
import { stripeService } from './stripe.service';
import { createLogger } from '../utils/logger';

const logger = createLogger('auth-service');

const SALT_ROUNDS = 12;

class AuthService {
    // Register new user
    async register(input: RegisterInput): Promise<{ user: User; token: string }> {
        const { email, password, firstName, lastName } = input;

        // Check if user exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            throw new AppError(409, ErrorCodes.ALREADY_EXISTS, 'Email already registered');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

        // Create Stripe customer
        const stripeCustomer = await stripeService.createCustomer(email, {
            firstName,
            lastName,
        });

        // Create user
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                firstName,
                lastName,
                stripeCustomerId: stripeCustomer.id,
            },
        });

        logger.info({ userId: user.id, email }, 'User registered successfully');

        // Generate token
        const token = this.generateToken(user);

        return { user, token };
    }

    // Login user
    async login(input: LoginInput): Promise<{ user: User; token: string }> {
        const { email, password } = input;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            throw new AppError(401, ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password');
        }

        if (!user.isActive) {
            throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'Account is deactivated');
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);

        if (!isValidPassword) {
            throw new AppError(401, ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password');
        }

        logger.info({ userId: user.id, email }, 'User logged in successfully');

        // Generate token
        const token = this.generateToken(user);

        return { user, token };
    }

    // Change password
    async changePassword(
        userId: string,
        currentPassword: string,
        newPassword: string
    ): Promise<void> {
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new AppError(404, ErrorCodes.NOT_FOUND, 'User not found');
        }

        // Verify current password
        const isValidPassword = await bcrypt.compare(currentPassword, user.password);

        if (!isValidPassword) {
            throw new AppError(401, ErrorCodes.INVALID_CREDENTIALS, 'Current password is incorrect');
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

        // Update password
        await prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword },
        });

        logger.info({ userId }, 'Password changed successfully');
    }

    // Generate JWT token
    private generateToken(user: User): string {
        const payload: JwtPayload = {
            userId: user.id,
            email: user.email,
        };

        return jwt.sign(payload, config.JWT_SECRET, {
            expiresIn: config.JWT_EXPIRES_IN,
        } as jwt.SignOptions);
    }

    // Verify and decode token
    verifyToken(token: string): JwtPayload {
        return jwt.verify(token, config.JWT_SECRET) as JwtPayload;
    }
}

export const authService = new AuthService();
