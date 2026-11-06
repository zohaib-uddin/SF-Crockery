import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import multer from 'multer';

const { JsonWebTokenError, TokenExpiredError } = jwt;

/**
 * Global Centralized Error Handling Middleware
 * Gracefully intercepts and transforms exceptions into standard JSON error responses.
 */
export const errorMiddleware = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // If headers already sent, delegate to Express default handler
  if (res.headersSent) {
    return next(err);
  }

  // 1. Handle Zod Validation Errors
  if (err instanceof ZodError) {
    const formattedErrors = err.issues.map((issue) => ({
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

  // 2. Handle JWT Errors
  if (err instanceof TokenExpiredError) {
    res.status(401).json({
      success: false,
      message: 'Your authentication session has expired. Please log in again.',
    });
    return;
  }

  if (err instanceof JsonWebTokenError) {
    res.status(401).json({
      success: false,
      message: 'Invalid or corrupted authentication token. Access denied.',
    });
    return;
  }

  // 3. Handle PostgreSQL Database Errors (pg error codes)
  if (err.code) {
    switch (err.code) {
      case '23505': // unique_violation
        res.status(409).json({
          success: false,
          message: 'Conflict: A record with this unique identifier or email already exists.',
          detail: err.detail || undefined,
        });
        return;

      case '23503': // foreign_key_violation
        res.status(400).json({
          success: false,
          message: 'Foreign key constraint violation: Referenced record does not exist.',
          detail: err.detail || undefined,
        });
        return;

      case '23502': // not_null_violation
        res.status(400).json({
          success: false,
          message: `Required database column '${err.column || 'field'}' cannot be null.`,
        });
        return;

      case '22P02': // invalid_text_representation
        res.status(400).json({
          success: false,
          message: 'Invalid data format or type provided in database query parameters.',
        });
        return;
    }
  }

  // 4. Handle Multer File Upload Errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        message: 'File upload error: Maximum file size limit is 5MB.',
      });
      return;
    }
    res.status(400).json({
      success: false,
      message: `File upload error: ${err.message}`,
    });
    return;
  }

  // 5. Handle JSON Body Parser Syntax Errors
  if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400 && 'body' in err) {
    res.status(400).json({
      success: false,
      message: 'Malformed JSON payload in request body.',
    });
    return;
  }

  // 6. Generic / Internal Server Errors
  console.error('❌ Unhandled Server Error:', err.stack || err);

  const statusCode = err.statusCode && typeof err.statusCode === 'number' ? err.statusCode : 500;
  const message =
    statusCode === 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred.'
      : err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

export default errorMiddleware;
