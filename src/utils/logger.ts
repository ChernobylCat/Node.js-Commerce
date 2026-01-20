import pino from 'pino';
import { config } from '../config';

// Create logger instance
export const logger = pino({
    level: config.LOG_LEVEL,
    transport:
        config.NODE_ENV === 'development'
            ? {
                target: 'pino-pretty',
                options: {
                    colorize: true,
                    translateTime: 'SYS:standard',
                    ignore: 'pid,hostname',
                },
            }
            : undefined,
    base: {
        env: config.NODE_ENV,
    },
    redact: {
        paths: ['password', 'authorization', 'cookie', 'req.headers.authorization'],
        censor: '[REDACTED]',
    },
});

// Child logger for specific modules
export const createLogger = (module: string): pino.Logger => {
    return logger.child({ module });
};
