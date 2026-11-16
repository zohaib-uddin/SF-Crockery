import { Router } from 'express';
import {
  getUserNotifications,
  markNotificationAsRead,
  toggleNotificationReadAdmin,
  createBroadcastNotification,
  getAllNotificationsAdmin,
  deleteNotification,
} from '../controllers/notificationController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

/**
 * @route   GET /api/notifications
 * @desc    Fetch notifications for authenticated user + global announcements
 * @access  Private
 */
router.get('/', authMiddleware, getUserNotifications);

/**
 * @route   GET /api/notifications/all
 * @desc    Fetch all notifications for admin console
 * @access  Admin Only
 */
router.get('/all', authMiddleware, adminMiddleware, getAllNotificationsAdmin);

/**
 * @route   PUT /api/notifications/:id/read
 * @desc    Mark a notification as read
 * @access  Private
 */
router.put('/:id/read', authMiddleware, markNotificationAsRead);

/**
 * @route   PUT /api/notifications/:id/toggle
 * @desc    Toggle notification read/unread status
 * @access  Admin Only
 */
router.put('/:id/toggle', authMiddleware, adminMiddleware, toggleNotificationReadAdmin);

/**
 * @route   POST /api/notifications/broadcast
 * @desc    Create global broadcast announcement
 * @access  Admin Only
 */
router.post('/broadcast', authMiddleware, adminMiddleware, createBroadcastNotification);

/**
 * @route   POST /api/notifications
 * @desc    Create broadcast announcement (alias)
 * @access  Admin Only
 */
router.post('/', authMiddleware, adminMiddleware, createBroadcastNotification);

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete notification
 * @access  Admin Only
 */
router.delete('/:id', authMiddleware, adminMiddleware, deleteNotification);

export default router;
