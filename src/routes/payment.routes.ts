import { Router } from 'express';
import { paymentController } from '../controllers/payment.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
    createCheckoutSchema,
    createPaymentIntentSchema,
    paginationSchema,
    subscriptionIdParamSchema,
} from '../schemas/payment.schema';

const router = Router();

// All payment routes require authentication
router.use(authenticate);

// Checkout session
router.post(
    '/checkout',
    validate(createCheckoutSchema),
    paymentController.createCheckout
);

// One-time payment
router.post(
    '/one-time',
    validate(createPaymentIntentSchema),
    paymentController.createPaymentIntent
);

// Billing portal
router.post('/portal', paymentController.createBillingPortal);

// Subscriptions
router.get(
    '/subscriptions',
    validate(paginationSchema, 'query'),
    paymentController.getSubscriptions
);

router.delete(
    '/subscriptions/:subscriptionId',
    validate(subscriptionIdParamSchema, 'params'),
    paymentController.cancelSubscription
);

// Payment history
router.get(
    '/history',
    validate(paginationSchema, 'query'),
    paymentController.getPaymentHistory
);

export default router;
