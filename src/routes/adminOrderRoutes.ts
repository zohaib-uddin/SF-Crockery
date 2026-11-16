import { Router } from 'express';
import {
  getAdminOrders,
  getAdminOrderById,
  updateAdminOrderStatus,
  deleteAdminOrder,
  sendOrderEmailAdmin,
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
 * @route   GET /api/admin/orders/:id
 * @desc    Fetch full details for an individual order
 * @access  Admin Only
 */
router.get('/:id', getAdminOrderById);

/**
 * @route   PUT /api/admin/orders/:id/status
 * @desc    Update order status, payment status, and tracking ID
 * @access  Admin Only
 */
router.put('/:id/status', updateAdminOrderStatus);

/**
 * @route   DELETE /api/admin/orders/:id
 * @desc    Permanently delete an order and its items
 * @access  Admin Only
 */
router.delete('/:id', deleteAdminOrder);

/**
 * @route   POST /api/admin/orders/:id/send-email
 * @desc    Dispatch notification email to customer
 * @access  Admin Only
 */
router.post('/:id/send-email', sendOrderEmailAdmin);

export default router;
