import { Router } from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from '../controllers/cartController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';

const router = Router();

/**
 * @route   GET /api/cart
 * @desc    Fetch all cart items for authenticated user with joined products and calculated totals
 * @access  Private
 */
router.get('/', authMiddleware, getCart);

/**
 * @route   POST /api/cart
 * @desc    Add product to cart or increment quantity
 * @access  Private
 */
router.post('/', authMiddleware, addToCart);

/**
 * @route   PUT /api/cart/:id
 * @desc    Update quantity of specific cart item
 * @access  Private
 */
router.put('/:id', authMiddleware, updateCartItem);

/**
 * @route   DELETE /api/cart/:id
 * @desc    Remove specific item from cart
 * @access  Private
 */
router.delete('/:id', authMiddleware, removeCartItem);

/**
 * @route   DELETE /api/cart
 * @desc    Clear all items from user cart
 * @access  Private
 */
router.delete('/', authMiddleware, clearCart);

export default router;
