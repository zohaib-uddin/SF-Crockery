import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { Notification, CreateBroadcastDTO } from '../types/interactions.ts';

// In-memory fallback notifications for offline / development mode
export let fallbackNotifications: Notification[] = [
  {
    id: 1,
    user_id: null,
    type: 'broadcast',
    title: 'Welcome to SM Crockery!',
    message: 'Enjoy exclusive discounts on luxury dinner sets and premium cookware.',
    is_read: false,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 2,
    user_id: null,
    type: 'broadcast',
    title: 'Free Shipping Nationwide',
    message: 'Free delivery applied on all orders above PKR 5,000.',
    is_read: false,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

let nextNotificationId = 3;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/notifications
 * Protected: Fetch notifications for the authenticated user + global announcements (user_id IS NULL).
 */
export const getUserNotifications = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const query = `
        SELECT id, user_id, type, title, message, is_read, created_at
        FROM public.notifications
        WHERE user_id::text = $1 OR user_id IS NULL
        ORDER BY created_at DESC
      `;

      const result = await pool.query(query, [userId]);

      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      // In-memory fallback
      const notifications = fallbackNotifications.filter(
        (n) => n.user_id === userId || n.user_id === null
      );

      res.status(200).json({
        success: true,
        data: notifications,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getUserNotifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve notifications. Internal server error.',
    });
  }
};

/**
 * PUT /api/notifications/:id/read
 * Protected: Mark a specific notification as read.
 */
export const markNotificationAsRead = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const notificationId = parseInt(req.params.id, 10);
    if (isNaN(notificationId) || notificationId <= 0) {
      res.status(400).json({ success: false, message: 'Valid notification ID is required.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const updateQuery = `
        UPDATE public.notifications
        SET is_read = true
        WHERE id = $1 AND (user_id::text = $2 OR user_id IS NULL)
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [notificationId, userId]);

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Notification not found.' });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Notification marked as read.',
        data: result.rows[0],
      });
    } else {
      // In-memory fallback
      const notification = fallbackNotifications.find(
        (n) => n.id === notificationId && (n.user_id === userId || n.user_id === null)
      );

      if (!notification) {
        res.status(404).json({ success: false, message: 'Notification not found.' });
        return;
      }

      notification.is_read = true;

      res.status(200).json({
        success: true,
        message: 'Notification marked as read.',
        data: notification,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in markNotificationAsRead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update notification. Internal server error.',
    });
  }
};

/**
 * POST /api/notifications/broadcast
 * Admin Only: Create a global broadcast notification (user_id = NULL).
 */
export const createBroadcastNotification = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { type, title, message }: CreateBroadcastDTO = req.body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
      res.status(400).json({ success: false, message: 'Notification title is required.' });
      return;
    }

    if (!message || typeof message !== 'string' || message.trim() === '') {
      res.status(400).json({ success: false, message: 'Notification message is required.' });
      return;
    }

    const notificationType = type && type.trim() !== '' ? type.trim() : 'broadcast';

    if (!isDbPlaceholder()) {
      const insertQuery = `
        INSERT INTO public.notifications (user_id, type, title, message, is_read)
        VALUES (NULL, $1, $2, $3, false)
        RETURNING *
      `;

      const result = await pool.query(insertQuery, [
        notificationType,
        title.trim(),
        message.trim(),
      ]);

      res.status(201).json({
        success: true,
        message: 'Broadcast notification created successfully.',
        data: result.rows[0],
      });
    } else {
      // In-memory fallback
      const newNotification: Notification = {
        id: nextNotificationId++,
        user_id: null,
        type: notificationType,
        title: title.trim(),
        message: message.trim(),
        is_read: false,
        created_at: new Date().toISOString(),
      };

      fallbackNotifications.unshift(newNotification);

      res.status(201).json({
        success: true,
        message: 'Broadcast notification created successfully.',
        data: newNotification,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in createBroadcastNotification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create broadcast notification. Internal server error.',
    });
  }
};

/**
 * GET /api/notifications/all
 * Admin Only: Fetch all notifications (both broadcast and user-specific) for management.
 */
export const getAllNotificationsAdmin = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    if (!isDbPlaceholder()) {
      const query = `
        SELECT id, user_id, type, title, message, is_read, created_at
        FROM public.notifications
        ORDER BY created_at DESC
      `;
      const result = await pool.query(query);
      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      res.status(200).json({
        success: true,
        data: [...fallbackNotifications].sort(
          (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        ),
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getAllNotificationsAdmin:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve notifications.',
    });
  }
};

/**
 * DELETE /api/notifications/:id
 * Admin Only: Delete a notification.
 */
export const deleteNotification = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const notificationId = parseInt(req.params.id, 10);
    if (isNaN(notificationId) || notificationId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid notification ID.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const result = await pool.query('DELETE FROM public.notifications WHERE id = $1 RETURNING id', [notificationId]);
      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Notification not found.' });
        return;
      }
      res.status(200).json({ success: true, message: 'Notification deleted successfully.' });
    } else {
      const idx = fallbackNotifications.findIndex((n) => n.id === notificationId);
      if (idx === -1) {
        res.status(404).json({ success: false, message: 'Notification not found.' });
        return;
      }
      fallbackNotifications.splice(idx, 1);
      res.status(200).json({ success: true, message: 'Notification deleted successfully.' });
    }
  } catch (error: any) {
    console.error('❌ Error in deleteNotification:', error);
    res.status(500).json({ success: false, message: 'Failed to delete notification.' });
  }
};
