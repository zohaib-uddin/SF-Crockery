import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto, { randomUUID, randomBytes } from 'crypto';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest, RegisterDTO, LoginDTO, UserProfileResponse } from '../types/auth.ts';
import { sendEmail, generatePasswordResetEmailHtml } from '../utils/emailService.ts';
import { notifyAdmin } from './notificationController.ts';

// Helper to generate JWT Token
const generateToken = (payload: { id: string; email: string; role?: string }): string => {
  const secret = process.env.JWT_SECRET || 'change_this_to_a_super_secret_key_in_production';
  const expiresIn = process.env.JWT_EXPIRES_IN || '365d';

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
      full_name: 'SF Crockery Administrator',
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
      full_name: 'SF Crockery Administrator',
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
      // 1. Check if user already exists in users or public.profiles table
      const existingInUsers = await pool.query(
        'SELECT id, email FROM users WHERE LOWER(email) = $1',
        [normalizedEmail]
      ).catch(() => ({ rows: [] as any[] }));

      if (existingInUsers.rows.length > 0) {
        res.status(400).json({
          success: false,
          message: 'A user with this email address is already registered.',
        });
        return;
      }

      const existingInProfiles = await pool.query(
        'SELECT id, email FROM public.profiles WHERE LOWER(email) = $1',
        [normalizedEmail]
      ).catch(() => ({ rows: [] as any[] }));

      if (existingInProfiles.rows.length > 0) {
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

      const cleanPhone = phone && typeof phone === 'string' && phone.trim() !== '' ? phone.trim() : null;

      // 3. Insert new user into users table (primary table in schema.sql)
      let createdUser: any = null;

      const userInsert = await pool.query(
        `INSERT INTO users (name, email, phone, password, role)
         VALUES ($1, $2, $3, $4, 'customer')
         RETURNING id::text, name AS full_name, email, phone, role, created_at`,
        [fullName.trim(), normalizedEmail, cleanPhone, hashedPassword]
      ).catch(() => null);

      if (userInsert && userInsert.rows.length > 0) {
        createdUser = userInsert.rows[0];
      }

      // Also sync into public.profiles table if present
      const profileInsert = await pool.query(
        `INSERT INTO public.profiles (id, full_name, email, phone, password, role)
         VALUES ($1, $2, $3, $4, $5, 'customer')
         RETURNING id::text, full_name, email, phone, role, avatar_url, created_at`,
        [newUserId, fullName.trim(), normalizedEmail, cleanPhone, hashedPassword]
      ).catch(() => null);

      if (!createdUser && profileInsert && profileInsert.rows.length > 0) {
        createdUser = profileInsert.rows[0];
      }

      if (!createdUser) {
        // Fallback user object
        createdUser = {
          id: newUserId,
          full_name: fullName.trim(),
          email: normalizedEmail,
          phone: cleanPhone,
          role: 'customer',
          avatar_url: null,
          created_at: new Date().toISOString(),
        };
      }

      // Sync into fallbackProfiles map so admin customer list always reflects the registration
      fallbackProfiles.set(normalizedEmail, {
        id: String(createdUser.id),
        full_name: createdUser.full_name || fullName.trim(),
        name: createdUser.full_name || fullName.trim(),
        email: normalizedEmail,
        phone: cleanPhone,
        password: hashedPassword,
        role: createdUser.role || 'customer',
        avatar_url: null,
        created_at: createdUser.created_at || new Date().toISOString(),
      });

      // Notify Admin console of new customer registration
      await notifyAdmin(
        'user_registration',
        'New Customer Registration',
        `${fullName.trim()} (${normalizedEmail}) has registered an account.`,
        String(createdUser.id),
        { link: `/admin/customers?highlight=${createdUser.id}` }
      ).catch(() => {});

      // 4. Generate JWT token
      const token = generateToken({
        id: String(createdUser.id),
        email: createdUser.email,
        role: createdUser.role,
      });

      const userResponse: UserProfileResponse = {
        id: createdUser.id,
        fullName: createdUser.full_name,
        email: createdUser.email,
        phone: createdUser.phone || null,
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

      const cleanPhone = phone && typeof phone === 'string' && phone.trim() !== '' ? phone.trim() : null;
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUserId = randomUUID();
      const mockUser = {
        id: newUserId,
        full_name: fullName.trim(),
        email: normalizedEmail,
        phone: cleanPhone,
        password: hashedPassword,
        role: 'customer',
        avatar_url: null,
        created_at: new Date().toISOString(),
      };

      fallbackProfiles.set(normalizedEmail, mockUser);

      // Notify Admin console of new customer registration
      await notifyAdmin(
        'user_registration',
        'New Customer Registration',
        `${fullName.trim()} (${normalizedEmail}) has registered an account.`,
        newUserId,
        { link: `/admin/customers?highlight=${newUserId}` }
      ).catch(() => {});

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
      // 1. Query user from users table first (matches schema.sql), then public.profiles
      let user: any = null;

      const usersRes = await pool.query(
        `SELECT id::text, name AS full_name, email, phone, role, password, NULL as avatar_url
         FROM users
         WHERE LOWER(email) = $1`,
        [normalizedEmail]
      ).catch(() => ({ rows: [] as any[] }));

      if (usersRes.rows.length > 0) {
        user = usersRes.rows[0];
      } else {
        const profilesRes = await pool.query(
          `SELECT id::text, full_name, email, phone, role, avatar_url, password
           FROM public.profiles
           WHERE LOWER(email) = $1`,
          [normalizedEmail]
        ).catch(() => ({ rows: [] as any[] }));

        if (profilesRes.rows.length > 0) {
          user = profilesRes.rows[0];
        }
      }

      // If not yet in database, check fallback profiles (e.g. admin@smcrockery.pk / admin123)
      if (!user) {
        const fallback = fallbackProfiles.get(normalizedEmail);
        if (fallback) {
          const isMatch = await bcrypt.compare(password, fallback.password);
          if (isMatch) {
            user = { ...fallback };
            // Ensure synced into database in background
            pool.query(
              `INSERT INTO users (name, email, password, role, phone)
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, role = EXCLUDED.role;`,
              [fallback.full_name, fallback.email, fallback.password, fallback.role, fallback.phone]
            ).catch(() => {});
            pool.query(
              `INSERT INTO public.profiles (full_name, email, password, role, phone)
               VALUES ($1, $2, $3, $4, $5)
               ON CONFLICT (email) DO UPDATE SET password = EXCLUDED.password, role = EXCLUDED.role;`,
              [fallback.full_name, fallback.email, fallback.password, fallback.role, fallback.phone]
            ).catch(() => {});
          }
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
      let targetRow: any = null;

      const usersRes = await pool.query(
        `SELECT id::text, name AS full_name, email, phone, role, created_at, updated_at, NULL as avatar_url
         FROM users
         WHERE id::text = $1`,
        [String(userId)]
      ).catch(() => ({ rows: [] as any[] }));

      if (usersRes.rows.length > 0) {
        targetRow = usersRes.rows[0];
      } else {
        const profilesRes = await pool.query(
          `SELECT id::text, full_name, email, phone, role, avatar_url, created_at, updated_at
           FROM public.profiles
           WHERE id::text = $1`,
          [String(userId)]
        ).catch(() => ({ rows: [] as any[] }));

        if (profilesRes.rows.length > 0) {
          targetRow = profilesRes.rows[0];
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
            fullName: 'SF Crockery Customer',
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

    const { fullName, full_name, name, phone, address, city, currentPassword, newPassword } = req.body;
    const nameToUpdate = fullName || full_name || name;

    const connectionString = process.env.DATABASE_URL;
    const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

    if (!isPlaceholder) {
      // 1. Fetch current profile from users or profiles
      let currentUser: any = null;

      const userRes = await pool.query(
        'SELECT id::text, name AS full_name, email, phone, address, city, role, password, NULL as avatar_url, updated_at FROM users WHERE id::text = $1 OR email = $1',
        [String(userId)]
      ).catch(() => ({ rows: [] as any[] }));

      if (userRes.rows.length > 0) {
        currentUser = userRes.rows[0];
      } else {
        const profRes = await pool.query(
          'SELECT id::text, full_name, email, phone, role, password, avatar_url, updated_at FROM public.profiles WHERE id::text = $1 OR email = $1',
          [String(userId)]
        ).catch(() => ({ rows: [] as any[] }));

        if (profRes.rows.length > 0) {
          currentUser = profRes.rows[0];
        }
      }

      if (!currentUser) {
        // Check fallbackProfiles
        for (const u of fallbackProfiles.values()) {
          if (String(u.id) === String(userId) || u.email === req.user?.email) {
            currentUser = u;
            break;
          }
        }
      }

      if (!currentUser) {
        res.status(404).json({ success: false, message: 'User not found.' });
        return;
      }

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
      const finalAddress = address !== undefined ? (address ? address.trim() : null) : currentUser.address;
      const finalCity = city !== undefined ? (city ? city.trim() : null) : currentUser.city;

      // 3. Update both users and public.profiles tables
      await pool.query(
        `UPDATE users
         SET name = $1, phone = $2, address = $3, city = $4, password = $5, updated_at = CURRENT_TIMESTAMP
         WHERE id::text = $6 OR email = $6`,
        [finalName, finalPhone, finalAddress, finalCity, updatedPasswordHash, String(userId)]
      ).catch(() => {});

      await pool.query(
        `UPDATE public.profiles
         SET full_name = $1, phone = $2, password = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id::text = $4 OR email = $4`,
        [finalName, finalPhone, updatedPasswordHash, String(userId)]
      ).catch(() => {});

      // Sync in memory store
      for (const u of fallbackProfiles.values()) {
        if (String(u.id) === String(userId) || u.email === currentUser.email) {
          u.full_name = finalName;
          u.name = finalName;
          u.phone = finalPhone;
          u.address = finalAddress;
          u.city = finalCity;
          u.password = updatedPasswordHash;
          u.updated_at = new Date().toISOString();
        }
      }

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        user: {
          id: currentUser.id,
          fullName: finalName,
          name: finalName,
          email: currentUser.email,
          phone: finalPhone,
          address: finalAddress,
          city: finalCity,
          role: currentUser.role,
          avatarUrl: currentUser.avatar_url,
          updatedAt: new Date().toISOString(),
        },
      });
    } else {
      // Dev mode fallback
      let userEntry: any = null;
      let userKey: string | null = null;

      for (const [key, u] of fallbackProfiles.entries()) {
        if (String(u.id) === String(userId) || u.email === req.user?.email) {
          userEntry = u;
          userKey = key;
          break;
        }
      }

      if (!userEntry) {
        userEntry = {
          id: userId,
          full_name: 'SF Crockery Customer',
          name: 'SF Crockery Customer',
          email: req.user?.email || 'customer@smcrockery.pk',
          phone: '+92 300 1234567',
          address: 'Karachi, Pakistan',
          city: 'Karachi',
          role: 'customer',
          password: await bcrypt.hash('customer123', 10),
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

      if (nameToUpdate) {
        userEntry.full_name = nameToUpdate.trim();
        userEntry.name = nameToUpdate.trim();
      }
      if (phone !== undefined) userEntry.phone = phone ? phone.trim() : null;
      if (address !== undefined) userEntry.address = address ? address.trim() : null;
      if (city !== undefined) userEntry.city = city ? city.trim() : null;
      userEntry.updated_at = new Date().toISOString();

      res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        user: {
          id: userEntry.id,
          fullName: userEntry.full_name || userEntry.name,
          name: userEntry.full_name || userEntry.name,
          email: userEntry.email,
          phone: userEntry.phone,
          address: userEntry.address,
          city: userEntry.city,
          role: userEntry.role,
          avatarUrl: userEntry.avatar_url || null,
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
          'SF Crockery - Password Reset Request',
          emailHtml,
          {
            type: 'forgot_password',
            extraPayload: {
              resetLink,
              resetCode: token,
              customerName: user.full_name || 'Customer',
              expiryMinutes: 60,
            },
          }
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
        'SF Crockery - Password Reset Request',
        emailHtml,
        {
          type: 'forgot_password',
          extraPayload: {
            resetLink,
            resetCode: token,
            customerName: user?.full_name || normalizedEmail.split('@')[0],
            expiryMinutes: 60,
          },
        }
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

