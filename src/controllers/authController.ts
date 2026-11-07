import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto, { randomUUID, randomBytes } from 'crypto';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest, RegisterDTO, LoginDTO, UserProfileResponse } from '../types/auth.ts';
import { sendEmail, generatePasswordResetEmailHtml } from '../utils/emailService.ts';

// Helper to generate JWT Token
const generateToken = (payload: { id: string; email: string; role?: string }): string => {
  const secret = process.env.JWT_SECRET || 'change_this_to_a_super_secret_key_in_production';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    { id: payload.id, email: payload.email, role: payload.role },
    secret,
    { expiresIn: expiresIn as any }
  );
};

// In-memory fallback store for offline development when DATABASE_URL is placeholder
export const fallbackProfiles = new Map<string, any>([
  [
    'admin@smcrockery.pk',
    {
      id: '00000000-0000-0000-0000-000000000001',
      full_name: 'SM Crockery Administrator',
      email: 'admin@smcrockery.pk',
      phone: '+92 305 7157770',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      created_at: new Date().toISOString(),
    },
  ],
  [
    'admin@smcrockery.com',
    {
      id: '00000000-0000-0000-0000-000000000001',
      full_name: 'SM Crockery Administrator',
      email: 'admin@smcrockery.com',
      phone: '+92 305 7157770',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      created_at: new Date().toISOString(),
    },
  ],
  [
    'customer@example.pk',
    {
      id: '00000000-0000-0000-0000-000000000002',
      full_name: 'Zohaib Uddin',
      email: 'customer@example.pk',
      phone: '+92 300 1234567',
      password: bcrypt.hashSync('customer123', 10),
      role: 'customer',
      avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
      created_at: new Date().toISOString(),
    },
  ],
  [
    'amina@example.pk',
    {
      id: '00000000-0000-0000-0000-000000000003',
      full_name: 'Amina Tariq',
      email: 'amina@example.pk',
      phone: '+92 321 9876543',
      password: bcrypt.hashSync('customer123', 10),
      role: 'customer',
      avatar_url: null,
      created_at: new Date().toISOString(),
    },
  ],
]);

/**
 * Register a new user
 * POST /api/auth/register
 */
export const registerUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { fullName, email, phone, password }: RegisterDTO = req.body;

    // Validate required fields
    if (!fullName || !email || !password) {
      res.status(400).json({
        success: false,
        message: 'Validation failed. Full name, email, and password are required.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if DATABASE_URL is placeholder
    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    if (!isPlaceholder) {
      // 1. Check if user already exists in profiles table
      const existingUserResult = await pool.query(
        'SELECT id, email FROM public.profiles WHERE LOWER(email) = $1',
        [normalizedEmail]
      );

      if (existingUserResult.rows.length > 0) {
        res.status(400).json({
          success: false,
          message: 'A user with this email address is already registered.',
        });
        return;
      }

      // 2. Hash password with bcryptjs (10 salt rounds)
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      const newUserId = randomUUID();

      // 3. Insert new user into profiles table (role = 'customer')
      const insertResult = await pool.query(
        `INSERT INTO public.profiles (id, full_name, email, phone, password, role)
         VALUES ($1, $2, $3, $4, $5, 'customer')
         RETURNING id, full_name, email, phone, role, avatar_url, created_at`,
        [newUserId, fullName.trim(), normalizedEmail, phone || null, hashedPassword]
      );

      // Also sync into users table if it exists
      await pool.query(
        `INSERT INTO users (name, email, password, role, phone)
         VALUES ($1, $2, $3, 'customer', $4)
         ON CONFLICT (email) DO NOTHING`,
        [fullName.trim(), normalizedEmail, hashedPassword, phone || null]
      ).catch(() => {});

      const createdUser = insertResult.rows[0];

      // 4. Generate JWT token
      const token = generateToken({
        id: createdUser.id,
        email: createdUser.email,
        role: createdUser.role,
      });

      const userResponse: UserProfileResponse = {
        id: createdUser.id,
        fullName: createdUser.full_name,
        email: createdUser.email,
        phone: createdUser.phone,
        role: createdUser.role,
        avatarUrl: createdUser.avatar_url,
        createdAt: createdUser.created_at,
      };

      res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        user: userResponse,
        token,
      });
    } else {
      // Offline fallback handling
      if (fallbackProfiles.has(normalizedEmail)) {
        res.status(400).json({
          success: false,
          message: 'A user with this email address is already registered.',
        });
        return;
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUserId = randomUUID();
      const mockUser = {
        id: newUserId,
        full_name: fullName.trim(),
        email: normalizedEmail,
        phone: phone || null,
        password: hashedPassword,
        role: 'customer',
        avatar_url: null,
        created_at: new Date().toISOString(),
      };

      fallbackProfiles.set(normalizedEmail, mockUser);
      const token = generateToken({ id: mockUser.id, email: mockUser.email, role: mockUser.role });

      res.status(201).json({
        success: true,
        message: 'Account created successfully (dev mode).',
        user: {
          id: mockUser.id,
          fullName: mockUser.full_name,
          email: mockUser.email,
          phone: mockUser.phone,
          role: mockUser.role,
          avatarUrl: mockUser.avatar_url,
        },
        token,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in registerUser:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register user. An internal database error occurred.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Login existing user
 * POST /api/auth/login
 */
export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password }: LoginDTO = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    if (!isPlaceholder) {
      // 1. Query user from profiles table or users table
      let userResult = await pool.query(
        `SELECT id::text, full_name, email, phone, role, avatar_url, password
         FROM public.profiles
         WHERE LOWER(email) = $1`,
        [normalizedEmail]
      );

      let user = userResult.rows[0];

      if (!user) {
        // Check users table (created by seed)
        const fallbackUsersRes = await pool.query(
          `SELECT id::text, name AS full_name, email, phone, role, password
           FROM users
           WHERE LOWER(email) = $1`,
          [normalizedEmail]
        ).catch(() => ({ rows: [] }));

        if (fallbackUsersRes.rows.length > 0) {
          user = fallbackUsersRes.rows[0];
          // Sync into profiles table
          await pool.query(
            `INSERT INTO public.profiles (full_name, email, phone, password, role)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (email) DO NOTHING`,
            [user.full_name, user.email, user.phone, user.password, user.role]
          ).catch(() => {});
        }
      }

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
        return;
      }

      // 2. Compare password with bcryptjs.compare
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
        return;
      }

      // 3. Generate JWT token
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      // 4. Return user details excluding password
      const userResponse: UserProfileResponse = {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatar_url,
      };

      res.status(200).json({
        success: true,
        message: 'Login successful.',
        user: userResponse,
        token,
      });
    } else {
      // Offline fallback handling
      const user = fallbackProfiles.get(normalizedEmail);

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
        return;
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        res.status(401).json({
          success: false,
          message: 'Invalid email or password.',
        });
        return;
      }

      const token = generateToken({ id: user.id, email: user.email, role: user.role });

      res.status(200).json({
        success: true,
        message: 'Login successful (dev mode).',
        user: {
          id: user.id,
          fullName: user.full_name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatarUrl: user.avatar_url,
        },
        token,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in loginUser:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process login. An internal database error occurred.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Get current user profile (Protected Route)
 * GET /api/auth/profile
 */
export const getUserProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized. No authenticated user identity found.',
      });
      return;
    }

    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    if (!isPlaceholder) {
      let result = await pool.query(
        `SELECT id::text, full_name, email, phone, role, avatar_url, created_at, updated_at
         FROM public.profiles
         WHERE id::text = $1`,
        [String(userId)]
      );

      let targetRow = result.rows[0];

      if (!targetRow) {
        const fallbackRes = await pool.query(
          `SELECT id::text, name AS full_name, email, phone, role, created_at, updated_at
           FROM users
           WHERE id::text = $1`,
          [String(userId)]
        ).catch(() => ({ rows: [] as any[] }));

        if (fallbackRes.rows.length > 0) {
          targetRow = fallbackRes.rows[0];
        }
      }

      if (!targetRow) {
        res.status(404).json({
          success: false,
          message: 'User profile not found in database.',
        });
        return;
      }

      const row = targetRow;
      const userProfile: UserProfileResponse = {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        phone: row.phone,
        role: row.role,
        avatarUrl: row.avatar_url,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };

      res.status(200).json({
        success: true,
        user: userProfile,
      });
    } else {
      // Offline fallback handling
      let foundUser = null;
      for (const u of fallbackProfiles.values()) {
        if (u.id === userId) {
          foundUser = u;
          break;
        }
      }

      if (!foundUser) {
        // Return active payload profile
        res.status(200).json({
          success: true,
          user: {
            id: userId,
            fullName: 'SM Crockery Customer',
            email: req.user?.email || 'customer@smcrockery.pk',
            phone: '+92 305 7157770',
            role: 'customer',
            avatarUrl: null,
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        user: {
          id: foundUser.id,
          fullName: foundUser.full_name,
          email: foundUser.email,
          phone: foundUser.phone,
          role: foundUser.role,
          avatarUrl: foundUser.avatar_url,
          createdAt: foundUser.created_at,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getUserProfile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve profile.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Update authenticated user / admin profile & password
 * PUT /api/auth/profile
 */
export const updateUserProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized.' });
      return;
    }

    const { fullName, full_name, phone, currentPassword, newPassword } = req.body;
    const nameToUpdate = fullName || full_name;

    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    if (!isPlaceholder) {
      // 1. Fetch current profile
      const userRes = await pool.query('SELECT * FROM public.profiles WHERE id = $1', [userId]);
      if (userRes.rows.length === 0) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

      const currentUser = userRes.rows[0];
      let updatedPasswordHash = currentUser.password;

      // 2. Validate password change if requested
      if (newPassword && newPassword.trim() !== '') {
        if (!currentPassword) {
          res.status(400).json({
            success: false,
            message: 'Current password is required to set a new password.',
          });
          return;
        }

        const isCurrentMatch = await bcrypt.compare(currentPassword, currentUser.password);
        if (!isCurrentMatch) {
          res.status(400).json({
            success: false,
            message: 'Current password provided is incorrect.',
          });
          return;
        }

        if (newPassword.length < 6) {
          res.status(400).json({
            success: false,
            message: 'New password must be at least 6 characters.',
          });
          return;
        }

        updatedPasswordHash = await bcrypt.hash(newPassword, 10);
      }

      const finalName = nameToUpdate ? nameToUpdate.trim() : currentUser.full_name;
      const finalPhone = phone !== undefined ? (phone ? phone.trim() : null) : currentUser.phone;

      // 3. Update profile
      const updateRes = await pool.query(
        `UPDATE public.profiles
         SET full_name = $1, phone = $2, password = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4
         RETURNING id, full_name, email, phone, role, avatar_url, updated_at`,
        [finalName, finalPhone, updatedPasswordHash, userId]
      );

      const updated = updateRes.rows[0];

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        user: {
          id: updated.id,
          fullName: updated.full_name,
          email: updated.email,
          phone: updated.phone,
          role: updated.role,
          avatarUrl: updated.avatar_url,
          updatedAt: updated.updated_at,
        },
      });
    } else {
      // Dev mode fallback
      let userEntry: any = null;
      let userKey: string | null = null;

      for (const [key, u] of fallbackProfiles.entries()) {
        if (u.id === userId || u.email === req.user?.email) {
          userEntry = u;
          userKey = key;
          break;
        }
      }

      if (!userEntry) {
        userEntry = {
          id: userId,
          full_name: 'Administrator',
          email: req.user?.email || 'admin@smcrockery.com',
          phone: '+92 300 1234567',
          role: 'admin',
          password: await bcrypt.hash('AdminPassword123!', 10),
        };
        fallbackProfiles.set(userEntry.email, userEntry);
      }

      if (newPassword && newPassword.trim() !== '') {
        if (!currentPassword) {
          res.status(400).json({ success: false, message: 'Current password is required.' });
          return;
        }
        const isMatch = await bcrypt.compare(currentPassword, userEntry.password);
        if (!isMatch) {
          res.status(400).json({ success: false, message: 'Current password is incorrect.' });
          return;
        }
        userEntry.password = await bcrypt.hash(newPassword, 10);
      }

      if (nameToUpdate) userEntry.full_name = nameToUpdate.trim();
      if (phone !== undefined) userEntry.phone = phone.trim();
      userEntry.updated_at = new Date().toISOString();

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        user: {
          id: userEntry.id,
          fullName: userEntry.full_name,
          email: userEntry.email,
          phone: userEntry.phone,
          role: userEntry.role,
          avatarUrl: userEntry.avatar_url,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in updateUserProfile:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

/**
 * Request password reset token and dispatch email
 * POST /api/auth/forgot-password
 */
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string' || email.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const token = randomBytes(20).toString('hex');
    const expires = new Date(Date.now() + 3600000); // 1 hour expiration
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetLink = `${frontendUrl}/reset-password/${token}`;

    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    if (!isPlaceholder) {
      // Find user
      const userRes = await pool.query(
        'SELECT id, email, full_name FROM public.profiles WHERE LOWER(email) = $1',
        [normalizedEmail]
      );

      if (userRes.rows.length > 0) {
        const user = userRes.rows[0];

        // Save token and expiration
        await pool.query(
          `UPDATE public.profiles
           SET reset_password_token = $1, reset_password_expires = $2
           WHERE id = $3`,
          [token, expires, user.id]
        );

        // Send branded reset email
        const emailHtml = generatePasswordResetEmailHtml(resetLink);
        await sendEmail(
          user.email,
          'SM Crockery - Password Reset Request',
          emailHtml
        );
      }
    } else {
      // Offline fallback handling
      const user = fallbackProfiles.get(normalizedEmail);
      if (user) {
        user.reset_password_token = token;
        user.reset_password_expires = expires.toISOString();
      }

      const emailHtml = generatePasswordResetEmailHtml(resetLink);
      await sendEmail(
        normalizedEmail,
        'SM Crockery - Password Reset Request',
        emailHtml
      );
    }

    // Always return generic success message to prevent email enumeration attacks
    res.status(200).json({
      success: true,
      message: 'If an account with that email exists, password reset instructions have been sent.',
      // Provide preview details in development mode for easy API testing
      ...(process.env.NODE_ENV !== 'production' && {
        devHint: 'Token generated for testing',
        resetToken: token,
        resetLink,
      }),
    });
  } catch (error: any) {
    console.error('❌ Error in forgotPassword:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process password reset request. Internal server error.',
    });
  }
};

/**
 * Reset password using valid reset token
 * POST /api/auth/reset-password
 */
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, newPassword } = req.body;

    if (!token || typeof token !== 'string' || token.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Password reset token is required.',
      });
      return;
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }

    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    if (!isPlaceholder) {
      // Find user where token matches and expires is in the future
      const userRes = await pool.query(
        `SELECT id, email
         FROM public.profiles
         WHERE reset_password_token = $1
           AND reset_password_expires > NOW()`,
        [token.trim()]
      );

      if (userRes.rows.length === 0) {
        res.status(400).json({
          success: false,
          message: 'Password reset token is invalid or has expired.',
        });
        return;
      }

      const user = userRes.rows[0];

      // Update password and clear token/expires
      await pool.query(
        `UPDATE public.profiles
         SET password = $1, reset_password_token = NULL, reset_password_expires = NULL
         WHERE id = $2`,
        [hashedPassword, user.id]
      );

      res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. You may now log in with your new password.',
      });
    } else {
      // In-memory fallback
      let foundUser: any = null;
      for (const u of fallbackProfiles.values()) {
        if (
          u.reset_password_token === token.trim() &&
          u.reset_password_expires &&
          new Date(u.reset_password_expires).getTime() > Date.now()
        ) {
          foundUser = u;
          break;
        }
      }

      if (!foundUser) {
        res.status(400).json({
          success: false,
          message: 'Password reset token is invalid or has expired.',
        });
        return;
      }

      foundUser.password = hashedPassword;
      foundUser.reset_password_token = null;
      foundUser.reset_password_expires = null;

      res.status(200).json({
        success: true,
        message: 'Password has been reset successfully. You may now log in with your new password.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in resetPassword:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password. Internal server error.',
    });
  }
};

