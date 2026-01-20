import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { authLimiter } from '../middleware/rateLimit.middleware';
import {
    registerSchema,
    loginSchema,
    changePasswordSchema,
    updateProfileSchema,
} from '../schemas/auth.schema';

const router = Router();

// Public routes (with rate limiting)
router.post(
    '/register',
    authLimiter,
    validate(registerSchema),
    authController.register
);

router.post(
    '/login',
    authLimiter,
    validate(loginSchema),
    authController.login
);

// Protected routes
router.get('/me', authenticate, authController.getProfile);

router.patch(
    '/profile',
    authenticate,
    validate(updateProfileSchema),
    authController.updateProfile
);

router.post(
    '/change-password',
    authenticate,
    validate(changePasswordSchema),
    authController.changePassword
);

export default router;
