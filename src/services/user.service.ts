import { User } from '@prisma/client';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { ErrorCodes } from '../types';
import { UpdateProfileInput } from '../schemas/auth.schema';

class UserService {
    // Get user by ID
    async getById(userId: string): Promise<User> {
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user) {
            throw new AppError(404, ErrorCodes.NOT_FOUND, 'User not found');
        }

        return user;
    }

    // Get user by email
    async getByEmail(email: string): Promise<User | null> {
        return prisma.user.findUnique({
            where: { email },
        });
    }

    // Get user by Stripe customer ID
    async getByStripeCustomerId(stripeCustomerId: string): Promise<User | null> {
        return prisma.user.findUnique({
            where: { stripeCustomerId },
        });
    }

    // Update user profile
    async updateProfile(userId: string, input: UpdateProfileInput): Promise<User> {
        const user = await prisma.user.update({
            where: { id: userId },
            data: input,
        });

        return user;
    }

    // Deactivate user
    async deactivate(userId: string): Promise<void> {
        await prisma.user.update({
            where: { id: userId },
            data: { isActive: false },
        });
    }

    // Update Stripe customer ID
    async updateStripeCustomerId(userId: string, stripeCustomerId: string): Promise<User> {
        return prisma.user.update({
            where: { id: userId },
            data: { stripeCustomerId },
        });
    }

    // Sanitize user object (remove sensitive fields)
    sanitize(user: User): Omit<User, 'password'> {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { password, ...sanitized } = user;
        return sanitized;
    }
}

export const userService = new UserService();
