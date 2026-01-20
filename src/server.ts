import app from './app';
import { config } from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { logger } from './utils/logger';

// Server instance
let server: ReturnType<typeof app.listen>;

// Start server
const startServer = async (): Promise<void> => {
    try {
        // Connect to database
        await connectDatabase();

        // Start listening
        server = app.listen(config.PORT, () => {
            logger.info(`🚀 Server running on port ${config.PORT}`);
            logger.info(`📍 Environment: ${config.NODE_ENV}`);
            logger.info(`🔗 API URL: http://localhost:${config.PORT}/api`);
            logger.info(`❤️  Health check: http://localhost:${config.PORT}/api/health`);
        });

        // Handle server errors
        server.on('error', (error: NodeJS.ErrnoException) => {
            if (error.code === 'EADDRINUSE') {
                logger.error(`Port ${config.PORT} is already in use`);
                process.exit(1);
            }
            throw error;
        });
    } catch (error) {
        logger.error({ err: error }, 'Failed to start server');
        process.exit(1);
    }
};

// Graceful shutdown
const gracefulShutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received. Starting graceful shutdown...`);

    // Close server
    if (server) {
        server.close(() => {
            logger.info('HTTP server closed');
        });
    }

    // Disconnect database
    await disconnectDatabase();

    logger.info('Graceful shutdown completed');
    process.exit(0);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    logger.error({ err: error }, 'Uncaught Exception');
    process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, _promise) => {
    logger.error({ reason }, 'Unhandled Rejection');
    process.exit(1);
});

// Start the server
startServer();
