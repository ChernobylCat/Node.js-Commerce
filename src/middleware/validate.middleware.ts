import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { AppError } from './error.middleware';
import { ErrorCodes } from '../types';

// Validation target types
type ValidationTarget = 'body' | 'query' | 'params';

// Create validation middleware for specific schema and target
export const validate = (schema: ZodSchema, target: ValidationTarget = 'body') => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            const data = req[target];
            const result = schema.safeParse(data);

            if (!result.success) {
                const details = result.error.errors.map((err) => ({
                    field: err.path.join('.'),
                    message: err.message,
                }));

                throw new AppError(
                    400,
                    ErrorCodes.VALIDATION_ERROR,
                    'Validation failed',
                    true,
                    details
                );
            }

            // Replace request data with parsed data (includes transformations)
            req[target] = result.data;
            next();
        } catch (error) {
            next(error);
        }
    };
};

// Validate multiple targets
export const validateAll = (schemas: Partial<Record<ValidationTarget, ZodSchema>>) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        try {
            const allErrors: Array<{ field: string; message: string }> = [];

            for (const [target, schema] of Object.entries(schemas)) {
                if (schema) {
                    const result = schema.safeParse(req[target as ValidationTarget]);

                    if (!result.success) {
                        result.error.errors.forEach((err) => {
                            allErrors.push({
                                field: `${target}.${err.path.join('.')}`,
                                message: err.message,
                            });
                        });
                    } else {
                        req[target as ValidationTarget] = result.data;
                    }
                }
            }

            if (allErrors.length > 0) {
                throw new AppError(
                    400,
                    ErrorCodes.VALIDATION_ERROR,
                    'Validation failed',
                    true,
                    allErrors
                );
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};
