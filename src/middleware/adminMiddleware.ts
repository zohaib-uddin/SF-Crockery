import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/auth.ts';

/**
 * Middleware to restrict route access exclusively to authenticated users with 'admin' role.
 * Must run after authMiddleware which populates req.user.
 */
export const adminMiddleware = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  // Check if user is authenticated and has strictly 'admin' role
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Access denied. Admin privileges required.',
    });
    return;
  }

  next();
};

export default adminMiddleware;
