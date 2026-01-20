import { Request, Response } from 'express';
import Stripe from 'stripe';
import { stripeService } from '../services/stripe.service';
import { AppError } from '../middleware/error.middleware';
import { sendSuccess } from '../utils/response';
import { ErrorCodes } from '../types';
import { createLogger } from '../utils/logger';

const logger = createLogger('webhook-controller');

export const webhookController = {
    // POST /api/webhooks/stripe
    handleStripeWebhook: async (req: Request, res: Response): Promise<void> => {
        const signature = req.headers['stripe-signature'] as string;

        if (!signature) {
            throw new AppError(400, ErrorCodes.STRIPE_ERROR, 'Missing Stripe signature');
        }

        let event: Stripe.Event;

        try {
            event = stripeService.constructWebhookEvent(req.body, signature);
        } catch (err) {
            logger.error({ error: err }, 'Webhook signature verification failed');
            throw new AppError(400, ErrorCodes.STRIPE_ERROR, 'Webhook signature verification failed');
        }

        logger.info({ eventType: event.type, eventId: event.id }, 'Processing webhook event');

        try {
            switch (event.type) {
                // Checkout events
                case 'checkout.session.completed': {
                    const session = event.data.object as Stripe.Checkout.Session;
                    await stripeService.handleCheckoutCompleted(session);
                    break;
                }

                // Subscription events
                case 'customer.subscription.created':
                case 'customer.subscription.updated':
                case 'customer.subscription.deleted': {
                    const subscription = event.data.object as Stripe.Subscription;
                    await stripeService.handleSubscriptionEvent(subscription);
                    break;
                }

                // Payment intent events
                case 'payment_intent.succeeded':
                case 'payment_intent.payment_failed': {
                    const paymentIntent = event.data.object as Stripe.PaymentIntent;
                    await stripeService.handlePaymentIntentEvent(paymentIntent);
                    break;
                }

                // Invoice events (useful for subscription renewals)
                case 'invoice.paid': {
                    const invoice = event.data.object as Stripe.Invoice;
                    logger.info({ invoiceId: invoice.id }, 'Invoice paid');
                    break;
                }

                case 'invoice.payment_failed': {
                    const invoice = event.data.object as Stripe.Invoice;
                    logger.warn({ invoiceId: invoice.id }, 'Invoice payment failed');
                    break;
                }

                default:
                    logger.debug({ eventType: event.type }, 'Unhandled webhook event type');
            }

            // Acknowledge receipt
            sendSuccess(res, { received: true });
        } catch (error) {
            logger.error({ eventType: event.type, error }, 'Error processing webhook');
            throw error;
        }
    },
};
