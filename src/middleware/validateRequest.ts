import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';

export type ValidationSource = 'body' | 'query' | 'params';

/**
 * Higher-order middleware function to validate incoming request data using Zod schemas.
 * 
 * @param schema - The Zod schema to validate against
 * @param source - The request property to validate ('body' | 'query' | 'params', default: 'body')
 */
export const validateRequest = (
  schema: ZodSchema,
  source: ValidationSource = 'body'
) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dataToValidate = req[source];
      const parsedData = await schema.parseAsync(dataToValidate);

      // Assign sanitized and parsed values back to request
      req[source] = parsedData;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const formattedErrors = error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
          code: issue.code,
        }));

        res.status(400).json({
          success: false,
          message: 'Validation failed. Please verify the submitted data.',
          errors: formattedErrors,
        });
        return;
      }

      next(error);
    }
  };
};
