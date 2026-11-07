import { Router } from 'express';
import {
  checkoutOrder,
  createDirectOrder,
  getUserOrders,
  getOrderById,
  updateOrderStatus,
} from '../controllers/orderController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

/**
 * @route   POST /api/orders
 * @desc    Direct checkout creation from storefront (saves to DB and notifies admin)
 * @access  Public / Authenticated
 */
router.post('/', createDirectOrder);

/**
 * @route   POST /api/orders/checkout
 * @desc    Create new order via atomic PostgreSQL transaction (stock check, coupon, deduction, cart clear)
 * @access  Private
 */
router.post('/checkout', authMiddleware, checkoutOrder);

/**
 * @route   GET /api/orders
 * @desc    Get order history summary for authenticated user
 * @access  Private
 */
router.get('/', authMiddleware, getUserOrders);

/**
 * @route   GET /api/orders/:id
 * @desc    Get complete order details with ordered product items
 * @access  Private (Owner or Admin)
 */
router.get('/:id', authMiddleware, getOrderById);

/**
 * @route   PUT /api/orders/:id/status
 * @desc    Update order status and optional tracking ID
 * @access  Admin Only
 */
router.put('/:id/status', authMiddleware, adminMiddleware, updateOrderStatus);

export default router;
