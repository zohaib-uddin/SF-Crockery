import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { sendEmail, generateOtpEmailHtml } from '../utils/emailService.ts';
import { fallbackProfiles } from './authController.ts';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

interface OtpRecord {
  id: number;
  email: string;
  phone?: string;
  otp_code: string;
  purpose: string;
  expires_at: Date;
  is_verified: boolean;
  created_at: Date;
}

// In-memory fallback OTP store
export const fallbackOtps: OtpRecord[] = [];
let nextOtpId = 1;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

// Auto-migration helper for otp_verifications table
let otpTableInitialized = false;
export const ensureOtpTableExists = async (): Promise<void> => {
  if (otpTableInitialized || isDbPlaceholder()) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS otp_verifications (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        otp_code VARCHAR(10) NOT NULL,
        purpose VARCHAR(50) NOT NULL DEFAULT 'checkout',
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        is_verified BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_otp_email_purpose ON otp_verifications (LOWER(email), purpose);
      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;
      ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE;
    `);
    otpTableInitialized = true;
  } catch (err: any) {
    console.warn('⚠️ OTP table ensure notice:', err.message);
  }
};

/**
 * POST /api/auth/send-otp
 * Sends a 6-digit verification code with 15-minute expiry to user email.
 */
export const sendOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureOtpTableExists();
    const { email, phone, purpose = 'checkout' } = req.body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ success: false, message: 'Valid email address is required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes expiry

    const purposeMap: Record<string, string> = {
      checkout: 'Checkout Verification',
      register: 'Account Registration Verification',
      forgot_password: 'Password Reset Verification',
      login: 'Sign-in Verification',
    };
    const purposeTitle = purposeMap[purpose] || 'Verification Code';

    if (!isDbPlaceholder()) {
      try {
        await pool.query(
          `INSERT INTO otp_verifications (email, phone, otp_code, purpose, expires_at, is_verified)
           VALUES ($1, $2, $3, $4, $5, false)`,
          [normalizedEmail, phone ? phone.trim() : null, otpCode, purpose, expiresAt]
        );
      } catch (dbErr: any) {
        console.warn('⚠️ DB OTP insert fallback:', dbErr.message);
      }
    }

    // Always maintain in-memory fallback
    fallbackOtps.unshift({
      id: nextOtpId++,
      email: normalizedEmail,
      phone: phone ? phone.trim() : undefined,
      otp_code: otpCode,
      purpose,
      expires_at: expiresAt,
      is_verified: false,
      created_at: new Date(),
    });

    // Send branded email with 6-digit OTP (via Apps Script or SMTP)
    const emailHtml = generateOtpEmailHtml(otpCode, purposeTitle);
    await sendEmail(
      normalizedEmail,
      `${otpCode} is your ${purposeTitle} - SM Crockery`,
      emailHtml,
      {
        type: 'otp',
        extraPayload: {
          otp: otpCode,
          purpose: purposeTitle,
          customerName: normalizedEmail.split('@')[0],
          expiryMinutes: 15,
        },
      }
    );

    res.status(200).json({
      success: true,
      message: `A 6-digit verification code has been dispatched to ${normalizedEmail}.`,
      expiresInMinutes: 15,
      // Dev hint for easy automated testing or when SMTP is offline
      devOtp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
    });
  } catch (error: any) {
    console.error('❌ Error in sendOtp:', error);
    res.status(500).json({ success: false, message: 'Failed to dispatch verification OTP.' });
  }
};

/**
 * POST /api/auth/verify-otp
 * Verifies the 6-digit code provided by user against database or memory store.
 */
export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureOtpTableExists();
    const { email, otp, purpose = 'checkout' } = req.body;

    if (!email || !otp) {
      res.status(400).json({ success: false, message: 'Email and 6-digit OTP code are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanOtp = otp.toString().trim();

    let matched = false;

    if (!isDbPlaceholder()) {
      try {
        const result = await pool.query(
          `SELECT id, otp_code, expires_at, is_verified
           FROM otp_verifications
           WHERE LOWER(email) = $1 AND purpose = $2 AND is_verified = false AND expires_at > CURRENT_TIMESTAMP
           ORDER BY created_at DESC
           LIMIT 1`,
          [normalizedEmail, purpose]
        );

        if (result.rows.length > 0 && result.rows[0].otp_code === cleanOtp) {
          matched = true;
          await pool.query('UPDATE otp_verifications SET is_verified = true WHERE id = $1', [result.rows[0].id]);
          // Mark user verified in DB if exists
          await pool.query('UPDATE users SET is_verified = true WHERE LOWER(email) = $1', [normalizedEmail]).catch(() => {});
          await pool.query('UPDATE public.profiles SET is_verified = true WHERE LOWER(email) = $1', [normalizedEmail]).catch(() => {});
        }
      } catch (err: any) {
        console.warn('⚠️ DB verify OTP notice:', err.message);
      }
    }

    if (!matched) {
      // Check in-memory fallback
      const memRecord = fallbackOtps.find(
        (o) =>
          o.email.toLowerCase() === normalizedEmail &&
          o.purpose === purpose &&
          !o.is_verified &&
          o.expires_at.getTime() > Date.now() &&
          o.otp_code === cleanOtp
      );

      if (memRecord) {
        matched = true;
        memRecord.is_verified = true;
        const profile = fallbackProfiles.get(normalizedEmail);
        if (profile) profile.is_verified = true;
      }
    }

    if (!matched) {
      res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please check your code or request a new one.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Verification successful!',
      verified: true,
    });
  } catch (error: any) {
    console.error('❌ Error in verifyOtp:', error);
    res.status(500).json({ success: false, message: 'Failed to verify OTP code.' });
  }
};

/**
 * POST /api/auth/guest-checkout-account
 * Automatically creates/links customer profile during final order checkout if guest.
 */
export const guestCheckoutAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureOtpTableExists();
    const { email, phone, fullName, address, city } = req.body;
    if (!email) {
      res.status(400).json({ success: false, message: 'Email is required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const incomingName = fullName ? fullName.trim() : normalizedEmail.split('@')[0];
    const cleanPhone = phone && phone.trim() ? phone.trim() : null;
    const cleanAddress = address && address.trim() ? address.trim() : null;
    const cleanCity = city && city.trim() ? city.trim() : null;

    const secret = process.env.JWT_SECRET || 'change_this_to_a_super_secret_key_in_production';
    const tempPassword = await bcrypt.hash(randomUUID(), 10);

    let userId: string = randomUUID();
    let isExisting = false;
    let resolvedName = incomingName;
    let resolvedPhone = cleanPhone;
    let resolvedAddress = cleanAddress;
    let resolvedCity = cleanCity;

    if (!isDbPlaceholder()) {
      try {
        const existing = await pool.query(
          'SELECT id, name, email, phone, address, city FROM users WHERE LOWER(email) = $1',
          [normalizedEmail]
        );
        if (existing.rows.length > 0) {
          const row = existing.rows[0];
          userId = String(row.id);
          isExisting = true;
          resolvedName = row.name || incomingName;
          resolvedPhone = row.phone && String(row.phone).trim() ? row.phone : cleanPhone;
          resolvedAddress = row.address && String(row.address).trim() ? row.address : cleanAddress;
          resolvedCity = row.city && String(row.city).trim() ? row.city : cleanCity;

          // Only fill missing phone/address/city — never overwrite existing values
          await pool.query(
            `UPDATE users
             SET phone = COALESCE(NULLIF(TRIM(phone), ''), $1),
                 address = COALESCE(NULLIF(TRIM(address), ''), $2),
                 city = COALESCE(NULLIF(TRIM(city), ''), $3),
                 is_verified = true
             WHERE id::text = $4`,
            [cleanPhone, cleanAddress, cleanCity, userId]
          ).catch(() => {});

          await pool.query(
            `UPDATE public.profiles
             SET phone = COALESCE(NULLIF(TRIM(phone), ''), $1),
                 is_verified = true
             WHERE LOWER(email) = $2`,
            [cleanPhone, normalizedEmail]
          ).catch(() => {});
        } else {
          const insertRes = await pool.query(
            `INSERT INTO users (name, email, phone, password, role, address, city, is_verified)
             VALUES ($1, $2, $3, $4, 'customer', $5, $6, true)
             RETURNING id::text`,
            [incomingName, normalizedEmail, cleanPhone, tempPassword, cleanAddress, cleanCity]
          );
          if (insertRes.rows.length > 0) {
            userId = insertRes.rows[0].id;
          }
          await pool.query(
            `INSERT INTO public.profiles (id, full_name, email, phone, password, role, is_verified)
             VALUES ($1, $2, $3, $4, $5, 'customer', true)
             ON CONFLICT (email) DO NOTHING`,
            [userId, incomingName, normalizedEmail, cleanPhone, tempPassword]
          ).catch(() => {});
        }
      } catch (err: any) {
        console.warn('⚠️ DB guest account notice:', err.message);
      }
    }

    // Mirror to in-memory fallback without overwriting existing profile data
    const existingFallback = fallbackProfiles.get(normalizedEmail);
    if (!existingFallback) {
      fallbackProfiles.set(normalizedEmail, {
        id: userId,
        full_name: resolvedName,
        name: resolvedName,
        email: normalizedEmail,
        phone: resolvedPhone,
        address: resolvedAddress,
        city: resolvedCity,
        role: 'customer',
        password: tempPassword,
        is_verified: true,
        created_at: new Date().toISOString(),
      });
    } else {
      isExisting = true;
      userId = String(existingFallback.id || userId);
      resolvedName = existingFallback.full_name || existingFallback.name || resolvedName;
      resolvedPhone = existingFallback.phone && String(existingFallback.phone).trim()
        ? existingFallback.phone
        : resolvedPhone;
      if (!existingFallback.phone && cleanPhone) {
        existingFallback.phone = cleanPhone;
      }
      existingFallback.is_verified = true;
    }

    const token = jwt.sign(
      { id: userId, email: normalizedEmail, role: 'customer' },
      secret,
      { expiresIn: '30d' }
    );

    res.status(200).json({
      success: true,
      message: isExisting ? 'Customer profile linked.' : 'Customer profile created successfully.',
      user: {
        id: userId,
        name: resolvedName,
        email: normalizedEmail,
        phone: resolvedPhone,
        address: resolvedAddress,
        city: resolvedCity,
        is_verified: true,
      },
      token,
    });
  } catch (error: any) {
    console.error('❌ Error in guestCheckoutAccount:', error);
    res.status(500).json({ success: false, message: 'Failed to process customer account.' });
  }
};

/**
 * POST /api/auth/reset-password-otp
 * Verifies the 6-digit code sent to email and updates the hashed password.
 */
export const resetPasswordWithOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    await ensureOtpTableExists();
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      res.status(400).json({ success: false, message: 'Email, verification code, and new password are required.' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const cleanOtp = otp.toString().trim();

    let matched = false;

    if (!isDbPlaceholder()) {
      try {
        const result = await pool.query(
          `SELECT id, otp_code, expires_at, is_verified
           FROM otp_verifications
           WHERE LOWER(email) = $1 AND purpose = 'forgot_password' AND is_verified = false AND expires_at > CURRENT_TIMESTAMP
           ORDER BY created_at DESC
           LIMIT 1`,
          [normalizedEmail]
        );

        if (result.rows.length > 0 && result.rows[0].otp_code === cleanOtp) {
          matched = true;
          await pool.query('UPDATE otp_verifications SET is_verified = true WHERE id = $1', [result.rows[0].id]);
        }
      } catch (err: any) {
        console.warn('⚠️ DB reset-password-otp notice:', err.message);
      }
    }

    if (!matched) {
      const memRecord = fallbackOtps.find(
        (o) =>
          o.email.toLowerCase() === normalizedEmail &&
          o.purpose === 'forgot_password' &&
          !o.is_verified &&
          o.expires_at.getTime() > Date.now() &&
          o.otp_code === cleanOtp
      );
      if (memRecord) {
        matched = true;
        memRecord.is_verified = true;
      }
    }

    if (!matched) {
      res.status(400).json({
        success: false,
        message: 'Invalid or expired verification code. Please check your email or request a new code.',
      });
      return;
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    if (!isDbPlaceholder()) {
      await pool.query(
        'UPDATE users SET password = $1, is_verified = true, updated_at = CURRENT_TIMESTAMP WHERE LOWER(email) = $2',
        [hashedPassword, normalizedEmail]
      ).catch(() => {});
      await pool.query(
        'UPDATE public.profiles SET password = $1, is_verified = true, updated_at = CURRENT_TIMESTAMP WHERE LOWER(email) = $2',
        [hashedPassword, normalizedEmail]
      ).catch(() => {});
    }

    // Update in-memory fallback
    const fallbackUser = fallbackProfiles.get(normalizedEmail);
    if (fallbackUser) {
      fallbackUser.password = hashedPassword;
      fallbackUser.is_verified = true;
    }

    res.status(200).json({
      success: true,
      message: 'Your password has been reset successfully! You can now log in with your new password.',
    });
  } catch (error: any) {
    console.error('❌ Error in resetPasswordWithOtp:', error);
    res.status(500).json({ success: false, message: 'Failed to reset password. Please try again.' });
  }
};

