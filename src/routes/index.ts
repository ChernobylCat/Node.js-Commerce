import { Router, Request, Response } from 'express';
import authRoutes from './auth.routes';
import paymentRoutes from './payment.routes';
import { webhookController } from '../controllers/webhook.controller';
import { webhookLimiter } from '../middleware/rateLimit.middleware';
import { sendSuccess } from '../utils/response';

const router = Router();

// Health check endpoint
router.get('/health', (_req: Request, res: Response) => {
    sendSuccess(res, {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});

// API routes
router.use('/auth', authRoutes);
router.use('/payments', paymentRoutes);

// Stripe webhook (needs raw body, so we handle it specially)
// This route uses express.raw() middleware in app.ts
router.post(
    '/webhooks/stripe',
    webhookLimiter,
    webhookController.handleStripeWebhook
);

export default router;
