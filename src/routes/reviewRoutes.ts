import { Router } from 'express';
import {
  createReview,
  getProductReviews,
  checkProductReviewEligibility,
  approveReview,
  deleteReview,
} from '../controllers/reviewController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

/**
 * @route   POST /api/reviews
 * @desc    Submit a review for a product (defaults to pending approval)
 * @access  Private
 */
router.post('/', authMiddleware, createReview);

/**
 * @route   GET /api/reviews/product/:productId/eligibility
 * @desc    Check whether current authenticated customer is eligible to review
 * @access  Private
 */
router.get('/product/:productId/eligibility', authMiddleware, checkProductReviewEligibility);

/**
 * @route   GET /api/reviews/product/:productId
 * @desc    Fetch approved reviews for a specific product with summary ratings
 * @access  Public
 */
router.get('/product/:productId', getProductReviews);

/**
 * @route   PUT /api/reviews/:id/approve
 * @desc    Approve review and recalculate target product average rating and reviews_count
 * @access  Admin Only
 */
router.put('/:id/approve', authMiddleware, adminMiddleware, approveReview);

/**
 * @route   DELETE /api/reviews/:id
 * @desc    Delete review and recalculate target product rating and reviews_count
 * @access  Admin Only
 */
router.delete('/:id', authMiddleware, adminMiddleware, deleteReview);

export default router;
