import { Request, Response } from 'express';
import { stripeService } from '../services/stripe.service';
import { prisma } from '../config/database';
import { asyncHandler, AppError } from '../middleware/error.middleware';
import { sendSuccess } from '../utils/response';
import { AuthenticatedRequest, ErrorCodes } from '../types';
import { CreateCheckoutInput, CreatePaymentIntentInput, PaginationInput } from '../schemas/payment.schema';

export const paymentController = {
    // POST /api/payments/checkout
    createCheckout: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;
        const input: CreateCheckoutInput = req.body;

        const session = await stripeService.createCheckoutSession({
            priceId: input.priceId,
            userId: user.id,
            mode: input.mode,
            quantity: input.quantity,
        });

        sendSuccess(
            res,
            {
                sessionId: session.id,
                url: session.url,
            },
            'Checkout session created'
        );
    }),

    // POST /api/payments/one-time
    createPaymentIntent: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;
        const input: CreatePaymentIntentInput = req.body;

        const paymentIntent = await stripeService.createPaymentIntent({
            amount: input.amount,
            currency: input.currency,
            userId: user.id,
            description: input.description,
        });

        sendSuccess(
            res,
            {
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id,
            },
            'Payment intent created'
        );
    }),

    // POST /api/payments/portal
    createBillingPortal: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;

        if (!user.stripeCustomerId) {
            throw new AppError(400, ErrorCodes.STRIPE_ERROR, 'No Stripe customer found');
        }

        const session = await stripeService.createBillingPortalSession(user.stripeCustomerId);

        sendSuccess(
            res,
            {
                url: session.url,
            },
            'Billing portal session created'
        );
    }),

    // GET /api/payments/subscriptions
    getSubscriptions: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;
        const pagination: PaginationInput = req.query as unknown as PaginationInput;

        const offset = (pagination.page - 1) * pagination.limit;

        const [subscriptions, total] = await Promise.all([
            prisma.subscription.findMany({
                where: { userId: user.id },
                orderBy: { createdAt: 'desc' },
                skip: offset,
                take: pagination.limit,
            }),
            prisma.subscription.count({
                where: { userId: user.id },
            }),
        ]);

        sendSuccess(res, {
            subscriptions,
            pagination: {
                page: pagination.page,
                limit: pagination.limit,
                total,
                totalPages: Math.ceil(total / pagination.limit),
            },
        });
    }),

    // DELETE /api/payments/subscriptions/:subscriptionId
    cancelSubscription: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;
        const { subscriptionId } = req.params;
        const { cancelImmediately } = req.body;

        // Find subscription in database
        const subscription = await prisma.subscription.findFirst({
            where: {
                id: subscriptionId,
                userId: user.id,
            },
        });

        if (!subscription) {
            throw new AppError(404, ErrorCodes.NOT_FOUND, 'Subscription not found');
        }

        // Cancel in Stripe
        const canceledSubscription = await stripeService.cancelSubscription(
            subscription.stripeSubscriptionId,
            cancelImmediately
        );

        // Update in database
        await prisma.subscription.update({
            where: { id: subscriptionId },
            data: {
                status: canceledSubscription.status,
                cancelAtPeriodEnd: canceledSubscription.cancel_at_period_end,
                canceledAt: canceledSubscription.canceled_at
                    ? new Date(canceledSubscription.canceled_at * 1000)
                    : null,
            },
        });

        sendSuccess(res, null, cancelImmediately
            ? 'Subscription canceled immediately'
            : 'Subscription will be canceled at the end of the billing period'
        );
    }),

    // GET /api/payments/history
    getPaymentHistory: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;
        const pagination: PaginationInput = req.query as unknown as PaginationInput;

        const offset = (pagination.page - 1) * pagination.limit;

        const [payments, total] = await Promise.all([
            prisma.payment.findMany({
                where: { userId: user.id },
                orderBy: { createdAt: 'desc' },
                skip: offset,
                take: pagination.limit,
            }),
            prisma.payment.count({
                where: { userId: user.id },
            }),
        ]);

        sendSuccess(res, {
            payments,
            pagination: {
                page: pagination.page,
                limit: pagination.limit,
                total,
                totalPages: Math.ceil(total / pagination.limit),
            },
        });
    }),
};
