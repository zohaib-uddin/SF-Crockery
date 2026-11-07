import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest, UserPayload } from '../types/auth.ts';

export const authMiddleware = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Access denied. Authorization Bearer token missing.',
      });
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access denied. Token not provided.',
      });
      return;
    }

    const jwtSecret = process.env.JWT_SECRET || 'change_this_to_a_super_secret_key_in_production';

    // Verify token
    const decoded = jwt.verify(token, jwtSecret) as UserPayload;

    if (!decoded || !decoded.id) {
      res.status(401).json({
        success: false,
        message: 'Invalid token payload.',
      });
      return;
    }

    // Verify user still exists in database
    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    if (!isPlaceholder) {
      const userResult = await pool.query(
        'SELECT id::text, full_name, email, role FROM public.profiles WHERE id::text = $1',
        [String(decoded.id)]
      ).catch(() => ({ rows: [] as any[] }));

      let userRow = userResult.rows[0];

      if (!userRow) {
        const usersFallback = await pool.query(
          'SELECT id::text, name as full_name, email, role FROM users WHERE id::text = $1',
          [String(decoded.id)]
        ).catch(() => ({ rows: [] as any[] }));

        if (usersFallback.rows.length > 0) {
          userRow = usersFallback.rows[0];
        }
      }

      if (!userRow) {
        res.status(401).json({
          success: false,
          message: 'Unauthorized. User record no longer exists in database.',
        });
        return;
      }

      req.user = {
        id: userRow.id,
        email: userRow.email,
        role: userRow.role,
      };
    } else {
      // In offline/placeholder mode, attach decoded payload
      req.user = decoded;
    }

    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      res.status(401).json({
        success: false,
        message: 'Unauthorized. Token has expired. Please log in again.',
      });
      return;
    }

    res.status(401).json({
      success: false,
      message: 'Unauthorized. Invalid authentication token.',
    });
  }
};
export default authMiddleware;
