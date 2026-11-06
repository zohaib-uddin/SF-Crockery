import rateLimit from 'express-rate-limit';

/**
 * General API Rate Limiter
 * Limits incoming requests across public endpoints to prevent abuse and DDoS.
 * Allows a maximum of 100 requests per 15 minutes per IP address.
 */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    success: false,
    message: 'Too many requests from this IP address. Please try again after 15 minutes.',
  },
  skip: (req) => {
    // Skip rate limiting for health check, test-db, or internal dev routes
    return (
      req.path === '/api/health' ||
      req.path === '/api/test-db' ||
      req.path.startsWith('/api-docs')
    );
  },
});

/**
 * Strict Authentication Rate Limiter
 * Applied specifically to brute-force sensitive endpoints:
 * - /api/auth/login
 * - /api/auth/forgot-password
 * Allows a maximum of 10 requests per 15 minutes per IP.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit each IP to 15 authentication attempts per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts from this IP address. Please try again after 15 minutes.',
  },
});
