import { PrismaClient } from '@prisma/client';
import { config } from './index';
import { logger } from '../utils/logger';

// Prisma client singleton
const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

export const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({
        log:
            config.NODE_ENV === 'development'
                ? ['query', 'info', 'warn', 'error']
                : ['error'],
    });

if (config.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}

// Database connection helper
export const connectDatabase = async (): Promise<void> => {
    try {
        await prisma.$connect();
        logger.info('✅ Database connected successfully');
    } catch (error) {
        logger.error({ err: error }, '❌ Database connection failed');
        process.exit(1);
    }
};

// Graceful shutdown
export const disconnectDatabase = async (): Promise<void> => {
    await prisma.$disconnect();
    logger.info('Database disconnected');
};
