import { Router } from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';

const router = Router();

/**
 * @route   GET /api/wishlist
 * @desc    Fetch all wishlist items for authenticated user
 * @access  Private
 */
router.get('/', authMiddleware, getWishlist);

/**
 * @route   POST /api/wishlist
 * @desc    Add product to wishlist (prevents duplicates)
 * @access  Private
 */
router.post('/', authMiddleware, addToWishlist);

/**
 * @route   DELETE /api/wishlist/:productId
 * @desc    Remove product from wishlist by product_id
 * @access  Private
 */
router.delete('/:productId', authMiddleware, removeFromWishlist);

export default router;
