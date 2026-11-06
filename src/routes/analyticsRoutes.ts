import { Router } from 'express';
import {
  getAnalyticsOverview,
  getSalesChart,
  getTopSellingProducts,
  getRecentOrders,
} from '../controllers/analyticsController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

/**
 * @route   GET /api/admin/analytics/overview
 * @desc    Get dashboard KPIs (total revenue, total orders, total customers, pending orders)
 * @access  Admin Only
 */
router.get('/overview', authMiddleware, adminMiddleware, getAnalyticsOverview);

/**
 * @route   GET /api/admin/analytics/sales-chart
 * @desc    Get revenue grouped by date for the last 30 days
 * @access  Admin Only
 */
router.get('/sales-chart', authMiddleware, adminMiddleware, getSalesChart);

/**
 * @route   GET /api/admin/analytics/top-products
 * @desc    Get top 5 best-selling products by quantity and revenue
 * @access  Admin Only
 */
router.get('/top-products', authMiddleware, adminMiddleware, getTopSellingProducts);

/**
 * @route   GET /api/admin/analytics/recent-orders
 * @desc    Get 10 most recent orders with customer profile data
 * @access  Admin Only
 */
router.get('/recent-orders', authMiddleware, adminMiddleware, getRecentOrders);

export default router;
