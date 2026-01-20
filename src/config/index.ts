import { z } from 'zod';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Environment schema with validation
const envSchema = z.object({
    // Server
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.string().default('3000').transform(Number),

    // Database
    DATABASE_URL: z.string().url(),

    // JWT
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().default('7d'),

    // Stripe
    STRIPE_SECRET_KEY: z.string().startsWith('sk_'),
    STRIPE_PUBLISHABLE_KEY: z.string().startsWith('pk_'),
    STRIPE_WEBHOOK_SECRET: z.string().startsWith('whsec_'),

    // URLs
    FRONTEND_URL: z.string().url().default('http://localhost:3001'),
    STRIPE_SUCCESS_URL: z.string().url().default('http://localhost:3001/payment/success'),
    STRIPE_CANCEL_URL: z.string().url().default('http://localhost:3001/payment/cancel'),

    // Rate Limiting
    RATE_LIMIT_WINDOW_MS: z.string().default('900000').transform(Number),
    RATE_LIMIT_MAX_REQUESTS: z.string().default('100').transform(Number),

    // Logging
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

// Parse and validate environment
const parseEnv = (): z.infer<typeof envSchema> => {
    const parsed = envSchema.safeParse(process.env);

    if (!parsed.success) {
        const errorMessage = parsed.error.errors
            .map((err) => `${err.path.join('.')}: ${err.message}`)
            .join('\n');
        throw new Error(`❌ Invalid environment variables:\n${errorMessage}`);
    }

    return parsed.data;
};

// Export validated config
export const config = parseEnv();

// Type export for use in other modules
export type Config = typeof config;
