import { Request, Response, NextFunction } from 'express';

/**
 * General API Rate Limiter
 * Pass-through middleware ensuring continuous unblocked operations in admin & storefront.
 */
export const generalLimiter = (req: Request, res: Response, next: NextFunction): void => {
  next();
};

/**
 * Strict Authentication Rate Limiter
 * Pass-through middleware ensuring seamless login & operations without 15-minute lockouts.
 */
export const authLimiter = (req: Request, res: Response, next: NextFunction): void => {
  next();
};

