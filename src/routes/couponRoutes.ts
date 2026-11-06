import { Router } from 'express';
import {
  validateCoupon,
  createCoupon,
  getAllCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon,
} from '../controllers/couponController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

/**
 * @route   POST /api/coupons/validate
 * @desc    Validate coupon code and compute discount
 * @access  Public / Protected
 */
router.post('/validate', validateCoupon);

/**
 * @route   POST /api/coupons
 * @desc    Create new coupon
 * @access  Admin Only
 */
router.post('/', authMiddleware, adminMiddleware, createCoupon);

/**
 * @route   GET /api/coupons
 * @desc    Get all coupons for management
 * @access  Admin Only
 */
router.get('/', authMiddleware, adminMiddleware, getAllCoupons);

/**
 * @route   GET /api/coupons/:id
 * @desc    Get coupon by ID
 * @access  Admin Only
 */
router.get('/:id', authMiddleware, adminMiddleware, getCouponById);

/**
 * @route   PUT /api/coupons/:id
 * @desc    Update coupon
 * @access  Admin Only
 */
router.put('/:id', authMiddleware, adminMiddleware, updateCoupon);

/**
 * @route   DELETE /api/coupons/:id
 * @desc    Delete coupon
 * @access  Admin Only
 */
router.delete('/:id', authMiddleware, adminMiddleware, deleteCoupon);

export default router;
