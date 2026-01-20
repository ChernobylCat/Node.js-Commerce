import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { userService } from '../services/user.service';
import { asyncHandler } from '../middleware/error.middleware';
import { sendSuccess } from '../utils/response';
import { AuthenticatedRequest } from '../types';
import { RegisterInput, LoginInput, ChangePasswordInput, UpdateProfileInput } from '../schemas/auth.schema';

export const authController = {
    // POST /api/auth/register
    register: asyncHandler(async (req: Request, res: Response) => {
        const input: RegisterInput = req.body;
        const { user, token } = await authService.register(input);

        sendSuccess(
            res,
            {
                user: userService.sanitize(user),
                token,
            },
            'Registration successful',
            201
        );
    }),

    // POST /api/auth/login
    login: asyncHandler(async (req: Request, res: Response) => {
        const input: LoginInput = req.body;
        const { user, token } = await authService.login(input);

        sendSuccess(
            res,
            {
                user: userService.sanitize(user),
                token,
            },
            'Login successful'
        );
    }),

    // GET /api/auth/me
    getProfile: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;

        sendSuccess(res, {
            user: userService.sanitize(user),
        });
    }),

    // PATCH /api/auth/profile
    updateProfile: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;
        const input: UpdateProfileInput = req.body;

        const updatedUser = await userService.updateProfile(user.id, input);

        sendSuccess(res, {
            user: userService.sanitize(updatedUser),
        }, 'Profile updated successfully');
    }),

    // POST /api/auth/change-password
    changePassword: asyncHandler(async (req: Request, res: Response) => {
        const { user } = req as AuthenticatedRequest;
        const input: ChangePasswordInput = req.body;

        await authService.changePassword(user.id, input.currentPassword, input.newPassword);

        sendSuccess(res, null, 'Password changed successfully');
    }),
};
