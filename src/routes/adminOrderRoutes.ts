import { Router } from 'express';
import {
  getAdminOrders,
  updateAdminOrderStatus,
} from '../controllers/adminOrderController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

// Protect all admin order management routes
router.use(authMiddleware, adminMiddleware);

/**
 * @route   GET /api/admin/orders
 * @desc    Fetch orders with advanced filtering (status, date range, search) and pagination
 * @access  Admin Only
 */
router.get('/', getAdminOrders);

/**
 * @route   PUT /api/admin/orders/:id/status
 * @desc    Update order status and trigger in-app notification when shipped or delivered
 * @access  Admin Only
 */
router.put('/:id/status', updateAdminOrderStatus);

export default router;
