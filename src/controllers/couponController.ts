import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import {
  Coupon,
  CreateCouponDTO,
  ValidateCouponDTO,
  CouponValidationResult,
} from '../types/orders.ts';
import { notifyAdmin } from './notificationController.ts';

// In-memory fallback coupons for offline / development mode
let fallbackCoupons: Coupon[] = [
  {
    id: 1,
    code: 'WELCOME10',
    discount_percentage: 10,
    start_date: new Date(Date.now() - 86400000 * 30).toISOString(),
    end_date: new Date(Date.now() + 86400000 * 365).toISOString(),
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    code: 'ROYAL15',
    discount_percentage: 15,
    start_date: new Date(Date.now() - 86400000 * 30).toISOString(),
    end_date: new Date(Date.now() + 86400000 * 180).toISOString(),
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 3,
    code: 'EXPIRED20',
    discount_percentage: 20,
    start_date: new Date(Date.now() - 86400000 * 60).toISOString(),
    end_date: new Date(Date.now() - 86400000 * 10).toISOString(),
    is_active: true,
    created_at: new Date().toISOString(),
  },
];

let nextCouponId = 4;

const checkedCouponAlerts = new Set<string>();
let lastCouponCheckAt = 0;

export const checkCouponsExpiryNotifications = async (force = false): Promise<void> => {
  try {
    const now = Date.now();
    if (!force && now - lastCouponCheckAt < 30_000) return;
    lastCouponCheckAt = now;

    const oneDayMs = 24 * 60 * 60 * 1000;

    let couponsToCheck: Coupon[] = [];
    if (!isDbPlaceholder()) {
      try {
        const res = await pool.query('SELECT * FROM coupons');
        couponsToCheck = res.rows;
      } catch (_) {
        couponsToCheck = fallbackCoupons;
      }
    } else {
      couponsToCheck = fallbackCoupons;
    }

    for (const c of couponsToCheck) {
      if (!c.end_date || !c.is_active) continue;
      const endMs = new Date(c.end_date).getTime();
      const diff = endMs - now;

      if (diff <= 0) {
        const alertKey = `expired_${c.id}_${c.code}`;
        if (!checkedCouponAlerts.has(alertKey)) {
          checkedCouponAlerts.add(alertKey);
          await notifyAdmin(
            'coupon_expired',
            'Coupon Expired',
            `Coupon code "${c.code}" has expired.`,
            null,
            { link: `/admin/coupons?highlight=${c.id}`, deduplicate: true }
          ).catch(() => {});
        }
      } else if (diff <= oneDayMs) {
        const alertKey = `expiring_${c.id}_${c.code}`;
        if (!checkedCouponAlerts.has(alertKey)) {
          checkedCouponAlerts.add(alertKey);
          const hoursLeft = Math.max(1, Math.round(diff / (60 * 60 * 1000)));
          await notifyAdmin(
            'coupon_expiring',
            'Coupon Expiring Soon',
            `Coupon code "${c.code}" will expire in ${hoursLeft} hours.`,
            null,
            { link: `/admin/coupons?highlight=${c.id}`, deduplicate: true }
          ).catch(() => {});
        }
      }
    }
  } catch (err: any) {
    console.warn('⚠️ Error checking coupon expiration:', err.message);
  }
};

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * POST /api/coupons/validate
 * Public/Protected: Validate a coupon code against cart total and calculate discount.
 */
export const validateCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const { code, cartTotal, subtotal }: any = req.body;

    if (!code || typeof code !== 'string' || code.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Coupon code is required.',
      });
      return;
    }

    const rawTotal = cartTotal !== undefined ? cartTotal : subtotal;
    const numericTotal = Number(rawTotal);
    if (isNaN(numericTotal) || numericTotal < 0) {
      res.status(400).json({
        success: false,
        message: 'Valid non-negative cart total is required.',
      });
      return;
    }

    const normalizedCode = code.trim().toUpperCase();
    const now = new Date();

    if (!isDbPlaceholder()) {
      const query = `
        SELECT id, code, discount_percentage, start_date, end_date, is_active
        FROM coupons
        WHERE UPPER(code) = $1
      `;

      const result = await pool.query(query, [normalizedCode]);

      if (result.rows.length === 0) {
        res.status(400).json({
          success: false,
          message: 'Invalid coupon code. Coupon does not exist.',
        });
        return;
      }

      const coupon = result.rows[0];

      if (!coupon.is_active) {
        res.status(400).json({
          success: false,
          message: 'This coupon has been deactivated.',
        });
        return;
      }

      const startDate = new Date(coupon.start_date);
      const endDate = new Date(coupon.end_date);

      if (now < startDate) {
        res.status(400).json({
          success: false,
          message: 'This coupon is not active yet.',
        });
        return;
      }

      if (now > endDate) {
        res.status(400).json({
          success: false,
          message: 'This coupon has expired.',
        });
        return;
      }

      const discountPercentage = Number(coupon.discount_percentage);
      const discountAmount = Math.round(((numericTotal * discountPercentage) / 100) * 100) / 100;
      const newTotal = Math.max(0, Math.round((numericTotal - discountAmount) * 100) / 100);

      const validationData: CouponValidationResult = {
        code: coupon.code,
        discount_percentage: discountPercentage,
        discount_amount: discountAmount,
        original_total: numericTotal,
        new_total: newTotal,
      };

      res.status(200).json({
        success: true,
        message: `Coupon '${coupon.code}' applied successfully (${discountPercentage}% off).`,
        data: validationData,
      });
    } else {
      // In-memory fallback
      const coupon = fallbackCoupons.find((c) => c.code === normalizedCode);

      if (!coupon) {
        res.status(400).json({
          success: false,
          message: 'Invalid coupon code. Coupon does not exist.',
        });
        return;
      }

      if (!coupon.is_active) {
        res.status(400).json({
          success: false,
          message: 'This coupon has been deactivated.',
        });
        return;
      }

      const startDate = new Date(coupon.start_date);
      const endDate = new Date(coupon.end_date);

      if (now < startDate) {
        res.status(400).json({
          success: false,
          message: 'This coupon is not active yet.',
        });
        return;
      }

      if (now > endDate) {
        res.status(400).json({
          success: false,
          message: 'This coupon has expired.',
        });
        return;
      }

      const discountPercentage = coupon.discount_percentage;
      const discountAmount = Math.round(((numericTotal * discountPercentage) / 100) * 100) / 100;
      const newTotal = Math.max(0, Math.round((numericTotal - discountAmount) * 100) / 100);

      res.status(200).json({
        success: true,
        message: `Coupon '${coupon.code}' applied successfully (${discountPercentage}% off).`,
        data: {
          code: coupon.code,
          discount_percentage: discountPercentage,
          discount_amount: discountAmount,
          original_total: numericTotal,
          new_total: newTotal,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error validating coupon:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to validate coupon. Internal server error.',
    });
  }
};

/**
 * POST /api/coupons
 * Admin Only: Create a new discount coupon.
 */
export const createCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      code,
      discount_percentage,
      start_date,
      end_date,
      is_active,
    }: CreateCouponDTO = req.body;

    if (!code || typeof code !== 'string' || code.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Coupon code is required.',
      });
      return;
    }

    const discount = Number(discount_percentage);
    if (isNaN(discount) || discount <= 0 || discount > 100) {
      res.status(400).json({
        success: false,
        message: 'Discount percentage must be a number between 1 and 100.',
      });
      return;
    }

    if (!start_date || !end_date) {
      res.status(400).json({
        success: false,
        message: 'Both start_date and end_date are required.',
      });
      return;
    }

    const startDate = new Date(start_date);
    const endDate = new Date(end_date);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      res.status(400).json({
        success: false,
        message: 'Invalid date format provided for start_date or end_date.',
      });
      return;
    }

    if (startDate >= endDate) {
      res.status(400).json({
        success: false,
        message: 'end_date must be strictly after start_date.',
      });
      return;
    }

    const normalizedCode = code.trim().toUpperCase();
    const activeFlag = is_active !== undefined ? Boolean(is_active) : true;

    if (!isDbPlaceholder()) {
      // Check duplicate code
      const duplicateCheck = await pool.query(
        'SELECT id FROM coupons WHERE UPPER(code) = $1',
        [normalizedCode]
      );

      if (duplicateCheck.rows.length > 0) {
        res.status(400).json({
          success: false,
          message: 'A coupon with this code already exists.',
        });
        return;
      }

      const insertQuery = `
        INSERT INTO coupons (code, discount_percentage, start_date, end_date, is_active)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `;

      const result = await pool.query(insertQuery, [
        normalizedCode,
        discount,
        startDate.toISOString(),
        endDate.toISOString(),
        activeFlag,
      ]);

      res.status(201).json({
        success: true,
        message: 'Coupon created successfully.',
        data: result.rows[0],
      });
    } else {
      // In-memory fallback
      if (fallbackCoupons.some((c) => c.code === normalizedCode)) {
        res.status(400).json({
          success: false,
          message: 'A coupon with this code already exists.',
        });
        return;
      }

      const newCoupon: Coupon = {
        id: nextCouponId++,
        code: normalizedCode,
        discount_percentage: discount,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        is_active: activeFlag,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      fallbackCoupons.push(newCoupon);

      res.status(201).json({
        success: true,
        message: 'Coupon created successfully.',
        data: newCoupon,
      });
    }
  } catch (error: any) {
    console.error('❌ Error creating coupon:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create coupon. Internal server error.',
    });
  }
};

/**
 * GET /api/coupons
 * Admin Only: Fetch all coupons for management.
 */
export const getAllCoupons = async (req: Request, res: Response): Promise<void> => {
  try {
    checkCouponsExpiryNotifications().catch(() => {});
    if (!isDbPlaceholder()) {
      const result = await pool.query('SELECT * FROM coupons ORDER BY created_at DESC');
      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      res.status(200).json({
        success: true,
        data: [...fallbackCoupons].sort(
          (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        ),
      });
    }
  } catch (error: any) {
    console.error('❌ Error fetching coupons:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve coupons. Internal server error.',
    });
  }
};

/**
 * GET /api/coupons/:id
 * Admin Only: Fetch a single coupon by ID.
 */
export const getCouponById = async (req: Request, res: Response): Promise<void> => {
  try {
    const couponId = parseInt(req.params.id, 10);
    if (isNaN(couponId) || couponId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid coupon ID.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const result = await pool.query('SELECT * FROM coupons WHERE id = $1', [couponId]);
      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Coupon not found.' });
        return;
      }
      res.status(200).json({ success: true, data: result.rows[0] });
    } else {
      const coupon = fallbackCoupons.find((c) => c.id === couponId);
      if (!coupon) {
        res.status(404).json({ success: false, message: 'Coupon not found.' });
        return;
      }
      res.status(200).json({ success: true, data: coupon });
    }
  } catch (error: any) {
    console.error('❌ Error fetching coupon by ID:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve coupon.' });
  }
};

/**
 * PUT /api/coupons/:id
 * Admin Only: Update an existing coupon.
 */
export const updateCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const couponId = parseInt(req.params.id, 10);
    if (isNaN(couponId) || couponId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid coupon ID.' });
      return;
    }

    const { code, discount_percentage, discountPercentage, start_date, startDate, end_date, endDate, is_active, isActive } = req.body;

    const finalCode = (code ? String(code).trim().toUpperCase() : undefined);
    const rawDiscount = discount_percentage !== undefined ? discount_percentage : discountPercentage;
    const finalDiscount = rawDiscount !== undefined ? Number(rawDiscount) : undefined;
    const finalStartDate = start_date || startDate;
    const finalEndDate = end_date || endDate;
    const finalActive = is_active !== undefined ? Boolean(is_active) : (isActive !== undefined ? Boolean(isActive) : undefined);

    if (!isDbPlaceholder()) {
      const existing = await pool.query('SELECT * FROM coupons WHERE id = $1', [couponId]);
      if (existing.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Coupon not found.' });
        return;
      }

      const current = existing.rows[0];
      const newCode = finalCode || current.code;
      const newDiscount = finalDiscount !== undefined && !isNaN(finalDiscount) ? finalDiscount : current.discount_percentage;
      const newStart = finalStartDate ? new Date(finalStartDate).toISOString() : current.start_date;
      const newEnd = finalEndDate ? new Date(finalEndDate).toISOString() : current.end_date;
      const newActive = finalActive !== undefined ? finalActive : current.is_active;

      if (newCode !== current.code) {
        const dupCheck = await pool.query('SELECT id FROM coupons WHERE UPPER(code) = $1 AND id != $2', [newCode, couponId]);
        if (dupCheck.rows.length > 0) {
          res.status(400).json({ success: false, message: 'A coupon with this code already exists.' });
          return;
        }
      }

      const updateQuery = `
        UPDATE coupons
        SET code = $1, discount_percentage = $2, start_date = $3, end_date = $4, is_active = $5, updated_at = CURRENT_TIMESTAMP
        WHERE id = $6
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [newCode, newDiscount, newStart, newEnd, newActive, couponId]);

      res.status(200).json({
        success: true,
        message: 'Coupon updated successfully.',
        data: result.rows[0],
      });
    } else {
      const idx = fallbackCoupons.findIndex((c) => c.id === couponId);
      if (idx === -1) {
        res.status(404).json({ success: false, message: 'Coupon not found.' });
        return;
      }

      const current = fallbackCoupons[idx];
      const newCode = finalCode || current.code;
      const newDiscount = finalDiscount !== undefined && !isNaN(finalDiscount) ? finalDiscount : current.discount_percentage;
      const newStart = finalStartDate ? new Date(finalStartDate).toISOString() : current.start_date;
      const newEnd = finalEndDate ? new Date(finalEndDate).toISOString() : current.end_date;
      const newActive = finalActive !== undefined ? finalActive : current.is_active;

      if (newCode !== current.code && fallbackCoupons.some((c) => c.code === newCode && c.id !== couponId)) {
        res.status(400).json({ success: false, message: 'A coupon with this code already exists.' });
        return;
      }

      fallbackCoupons[idx] = {
        ...current,
        code: newCode,
        discount_percentage: newDiscount,
        start_date: newStart,
        end_date: newEnd,
        is_active: newActive,
        updated_at: new Date().toISOString(),
      };

      res.status(200).json({
        success: true,
        message: 'Coupon updated successfully.',
        data: fallbackCoupons[idx],
      });
    }
  } catch (error: any) {
    console.error('❌ Error updating coupon:', error);
    res.status(500).json({ success: false, message: 'Failed to update coupon.' });
  }
};

/**
 * DELETE /api/coupons/:id
 * Admin Only: Delete a coupon.
 */
export const deleteCoupon = async (req: Request, res: Response): Promise<void> => {
  try {
    const couponId = parseInt(req.params.id, 10);
    if (isNaN(couponId) || couponId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid coupon ID.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const result = await pool.query('DELETE FROM coupons WHERE id = $1 RETURNING id', [couponId]);
      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Coupon not found.' });
        return;
      }
      res.status(200).json({ success: true, message: 'Coupon deleted successfully.' });
    } else {
      const idx = fallbackCoupons.findIndex((c) => c.id === couponId);
      if (idx === -1) {
        res.status(404).json({ success: false, message: 'Coupon not found.' });
        return;
      }
      fallbackCoupons.splice(idx, 1);
      res.status(200).json({ success: true, message: 'Coupon deleted successfully.' });
    }
  } catch (error: any) {
    console.error('❌ Error deleting coupon:', error);
    res.status(500).json({ success: false, message: 'Failed to delete coupon.' });
  }
};
