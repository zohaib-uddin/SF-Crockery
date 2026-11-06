import { Router } from 'express';
import {
  getAdminReviews,
  updateAdminReview,
  deleteAdminReview,
} from '../controllers/adminReviewController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

// Protect all admin review routes
router.use(authMiddleware, adminMiddleware);

/**
 * @route   GET /api/admin/reviews
 * @desc    Fetch all product reviews with filters (is_approved, product_id) and pagination
 * @access  Admin Only
 */
router.get('/', getAdminReviews);

/**
 * @route   PUT /api/admin/reviews/:id
 * @desc    Approve or reject review and trigger product rating recalculation
 * @access  Admin Only
 */
router.put('/:id', updateAdminReview);

/**
 * @route   DELETE /api/admin/reviews/:id
 * @desc    Delete review and recalculate product rating
 * @access  Admin Only
 */
router.delete('/:id', deleteAdminReview);

export default router;
