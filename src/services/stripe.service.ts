import Stripe from 'stripe';
import { stripe, stripeConfig } from '../config/stripe';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { ErrorCodes, CheckoutSessionOptions, PaymentIntentOptions } from '../types';
import { createLogger } from '../utils/logger';

const logger = createLogger('stripe-service');

class StripeService {
    // ============================================
    // CUSTOMER MANAGEMENT
    // ============================================

    // Create a new Stripe customer
    async createCustomer(
        email: string,
        metadata?: { firstName?: string; lastName?: string }
    ): Promise<Stripe.Customer> {
        const customer = await stripe.customers.create({
            email,
            name: metadata?.firstName && metadata?.lastName
                ? `${metadata.firstName} ${metadata.lastName}`
                : undefined,
            metadata: {
                firstName: metadata?.firstName || '',
                lastName: metadata?.lastName || '',
            },
        });

        logger.info({ customerId: customer.id, email }, 'Stripe customer created');
        return customer;
    }

    // Get customer by ID
    async getCustomer(customerId: string): Promise<Stripe.Customer | Stripe.DeletedCustomer> {
        return stripe.customers.retrieve(customerId);
    }

    // Update customer
    async updateCustomer(
        customerId: string,
        data: Stripe.CustomerUpdateParams
    ): Promise<Stripe.Customer> {
        return stripe.customers.update(customerId, data);
    }

    // ============================================
    // CHECKOUT SESSIONS
    // ============================================

    // Create checkout session for subscription or one-time payment
    async createCheckoutSession(options: CheckoutSessionOptions): Promise<Stripe.Checkout.Session> {
        const { priceId, userId, mode, quantity = 1, metadata = {} } = options;

        // Get user with Stripe customer ID
        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user?.stripeCustomerId) {
            throw new AppError(400, ErrorCodes.STRIPE_ERROR, 'User does not have a Stripe customer ID');
        }

        const session = await stripe.checkout.sessions.create({
            customer: user.stripeCustomerId,
            mode,
            payment_method_types: ['card'],
            line_items: [
                {
                    price: priceId,
                    quantity,
                },
            ],
            success_url: `${stripeConfig.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: stripeConfig.cancelUrl,
            metadata: {
                userId,
                ...metadata,
            },
            subscription_data: mode === 'subscription' ? {
                metadata: {
                    userId,
                },
            } : undefined,
        });

        logger.info({ sessionId: session.id, userId, mode }, 'Checkout session created');
        return session;
    }

    // Get checkout session
    async getCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
        return stripe.checkout.sessions.retrieve(sessionId, {
            expand: ['subscription', 'payment_intent'],
        });
    }

    // ============================================
    // PAYMENT INTENTS (One-time payments)
    // ============================================

    // Create payment intent
    async createPaymentIntent(options: PaymentIntentOptions): Promise<Stripe.PaymentIntent> {
        const { amount, currency = 'usd', userId, description, metadata = {} } = options;

        const user = await prisma.user.findUnique({
            where: { id: userId },
        });

        if (!user?.stripeCustomerId) {
            throw new AppError(400, ErrorCodes.STRIPE_ERROR, 'User does not have a Stripe customer ID');
        }

        const paymentIntent = await stripe.paymentIntents.create({
            amount,
            currency,
            customer: user.stripeCustomerId,
            description,
            automatic_payment_methods: {
                enabled: true,
            },
            metadata: {
                userId,
                ...metadata,
            },
        });

        logger.info({ paymentIntentId: paymentIntent.id, userId, amount }, 'Payment intent created');
        return paymentIntent;
    }

    // Get payment intent
    async getPaymentIntent(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
        return stripe.paymentIntents.retrieve(paymentIntentId);
    }

    // ============================================
    // SUBSCRIPTIONS
    // ============================================

    // Get subscription
    async getSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
        return stripe.subscriptions.retrieve(subscriptionId);
    }

    // Cancel subscription
    async cancelSubscription(
        stripeSubscriptionId: string,
        cancelImmediately = false
    ): Promise<Stripe.Subscription> {
        if (cancelImmediately) {
            return stripe.subscriptions.cancel(stripeSubscriptionId);
        }

        return stripe.subscriptions.update(stripeSubscriptionId, {
            cancel_at_period_end: true,
        });
    }

    // Resume subscription (undo cancel_at_period_end)
    async resumeSubscription(stripeSubscriptionId: string): Promise<Stripe.Subscription> {
        return stripe.subscriptions.update(stripeSubscriptionId, {
            cancel_at_period_end: false,
        });
    }

    // Update subscription price
    async updateSubscriptionPrice(
        stripeSubscriptionId: string,
        newPriceId: string
    ): Promise<Stripe.Subscription> {
        const subscription = await this.getSubscription(stripeSubscriptionId);

        return stripe.subscriptions.update(stripeSubscriptionId, {
            items: [
                {
                    id: subscription.items.data[0].id,
                    price: newPriceId,
                },
            ],
            proration_behavior: 'create_prorations',
        });
    }

    // ============================================
    // BILLING PORTAL
    // ============================================

    // Create billing portal session
    async createBillingPortalSession(
        customerId: string,
        returnUrl?: string
    ): Promise<Stripe.BillingPortal.Session> {
        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: returnUrl || stripeConfig.successUrl,
        });

        logger.info({ sessionId: session.id, customerId }, 'Billing portal session created');
        return session;
    }

    // ============================================
    // WEBHOOK EVENT HANDLING
    // ============================================

    // Construct and verify webhook event
    constructWebhookEvent(payload: Buffer, signature: string): Stripe.Event {
        return stripe.webhooks.constructEvent(
            payload,
            signature,
            stripeConfig.webhookSecret
        );
    }

    // Handle checkout.session.completed event
    async handleCheckoutCompleted(session: Stripe.Checkout.Session): Promise<void> {
        const userId = session.metadata?.userId;

        if (!userId) {
            logger.warn({ sessionId: session.id }, 'No userId in session metadata');
            return;
        }

        if (session.mode === 'subscription' && session.subscription) {
            const subscription = await this.getSubscription(session.subscription as string);
            await this.syncSubscription(subscription, userId);
        }

        if (session.mode === 'payment' && session.payment_intent) {
            const paymentIntent = await this.getPaymentIntent(session.payment_intent as string);
            await this.savePayment(paymentIntent, userId);
        }

        logger.info({ sessionId: session.id, userId }, 'Checkout session completed');
    }

    // Handle subscription events
    async handleSubscriptionEvent(subscription: Stripe.Subscription): Promise<void> {
        const userId = subscription.metadata?.userId;

        if (!userId) {
            // Try to find user by customer ID
            const user = await prisma.user.findUnique({
                where: { stripeCustomerId: subscription.customer as string },
            });

            if (!user) {
                logger.warn({ subscriptionId: subscription.id }, 'No user found for subscription');
                return;
            }

            await this.syncSubscription(subscription, user.id);
            return;
        }

        await this.syncSubscription(subscription, userId);
    }

    // Handle payment intent events
    async handlePaymentIntentEvent(paymentIntent: Stripe.PaymentIntent): Promise<void> {
        const userId = paymentIntent.metadata?.userId;

        if (!userId) {
            const user = await prisma.user.findUnique({
                where: { stripeCustomerId: paymentIntent.customer as string },
            });

            if (!user) {
                logger.warn({ paymentIntentId: paymentIntent.id }, 'No user found for payment');
                return;
            }

            await this.savePayment(paymentIntent, user.id);
            return;
        }

        await this.savePayment(paymentIntent, userId);
    }

    // ============================================
    // DATABASE SYNC
    // ============================================

    // Sync subscription to database
    private async syncSubscription(
        subscription: Stripe.Subscription,
        userId: string
    ): Promise<void> {
        const data = {
            stripeSubscriptionId: subscription.id,
            stripePriceId: subscription.items.data[0]?.price.id,
            stripeProductId: subscription.items.data[0]?.price.product as string,
            status: subscription.status,
            currentPeriodStart: new Date(subscription.current_period_start * 1000),
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
            canceledAt: subscription.canceled_at
                ? new Date(subscription.canceled_at * 1000)
                : null,
            userId,
        };

        await prisma.subscription.upsert({
            where: { stripeSubscriptionId: subscription.id },
            create: data,
            update: data,
        });

        logger.info({ subscriptionId: subscription.id, userId, status: subscription.status }, 'Subscription synced');
    }

    // Save payment to database
    private async savePayment(
        paymentIntent: Stripe.PaymentIntent,
        userId: string
    ): Promise<void> {
        await prisma.payment.upsert({
            where: { stripePaymentId: paymentIntent.id },
            create: {
                stripePaymentId: paymentIntent.id,
                amount: paymentIntent.amount,
                currency: paymentIntent.currency,
                status: paymentIntent.status,
                description: paymentIntent.description,
                metadata: paymentIntent.metadata,
                userId,
            },
            update: {
                status: paymentIntent.status,
            },
        });

        logger.info({ paymentIntentId: paymentIntent.id, userId, status: paymentIntent.status }, 'Payment saved');
    }
}

export const stripeService = new StripeService();
