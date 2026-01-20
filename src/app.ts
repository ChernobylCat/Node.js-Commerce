import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes';
import { config } from './config';
import { apiLimiter } from './middleware/rateLimit.middleware';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

// Create Express app
const app: Application = express();

// ===========================================
// SECURITY MIDDLEWARE
// ===========================================

// Security headers
app.use(helmet());

// CORS
app.use(
    cors({
        origin: config.FRONTEND_URL,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Rate limiting
app.use('/api', apiLimiter);

// ===========================================
// BODY PARSING
// ===========================================

// Raw body for Stripe webhooks (must be before JSON parser)
app.use(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' })
);

// JSON body parser for all other routes
app.use(express.json({ limit: '10kb' }));

// URL-encoded body parser
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ===========================================
// ROUTES
// ===========================================

// API routes
app.use('/api', routes);

// Root route
app.get('/', (_req, res) => {
    res.json({
        name: 'Node.js Stripe Backend',
        version: '1.0.0',
        documentation: '/api/docs',
        health: '/api/health',
    });
});

// ===========================================
// ERROR HANDLING
// ===========================================

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

export default app;
