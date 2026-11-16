import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { Notification, CreateBroadcastDTO } from '../types/interactions.ts';

// In-memory fallback notifications for real events (signups, orders, broadcasts)
export let fallbackNotifications: Notification[] = [];

let nextNotificationId = 1;

let notificationsSchemaReady = false;

const ensureNotificationsSchema = async (): Promise<void> => {
  if (notificationsSchemaReady || isDbPlaceholder()) return;
  try {
    await pool.query(`
      ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_user_id_fkey;
      ALTER TABLE public.notifications ALTER COLUMN user_id TYPE TEXT USING user_id::text;
      ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS link VARCHAR(255);
      ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS metadata JSONB;
      ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS read_at TIMESTAMP WITH TIME ZONE;
      ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP;
    `);
    notificationsSchemaReady = true;
  } catch (_) {}
};

/**
 * System helper to insert an administrative notification for new signups, order placements, stock alerts, messages, reviews, coupons, etc.
 */
export const notifyAdmin = async (
  type: string,
  title: string,
  message: string,
  userId?: string | null,
  metadata?: { link?: string; deduplicate?: boolean; [key: string]: any }
): Promise<void> => {
  const link = metadata?.link || null;
  const shouldDedup = Boolean(metadata?.deduplicate) || ['low_stock', 'out_of_stock', 'coupon_expiring', 'coupon_expired'].includes(type);

  if (shouldDedup) {
    const existingMemDup = fallbackNotifications.find(
      (n) => n.type === type && ((link && n.link === link) || (n.title === title && n.message === message)) && (!n.is_read || type.startsWith('coupon_'))
    );
    if (existingMemDup) return;
  }

  const newNotif: Notification = {
    id: nextNotificationId++,
    user_id: userId || null,
    type,
    title,
    message,
    is_read: false,
    read_at: null,
    link,
    metadata: metadata || null,
    created_at: new Date().toISOString(),
  };

  if (!isDbPlaceholder()) {
    try {
      await ensureNotificationsSchema();

      if (shouldDedup && link) {
        const dupRes = await pool.query(
          type.startsWith('coupon_')
            ? `SELECT id FROM public.notifications WHERE type = $1 AND link = $2 LIMIT 1`
            : `SELECT id FROM public.notifications WHERE type = $1 AND link = $2 AND is_read = false LIMIT 1`,
          [type, link]
        ).catch(() => ({ rows: [] as any[] }));
        if (dupRes.rows.length > 0) return;
      }

      const ins = await pool.query(
        `INSERT INTO public.notifications (user_id, type, title, message, is_read, link, metadata)
         VALUES ($1, $2, $3, $4, false, $5, $6)
         RETURNING id, created_at`,
        [userId || null, type, title, message, link, metadata ? JSON.stringify(metadata) : null]
      );
      if (ins.rows[0]?.id) {
        newNotif.id = ins.rows[0].id;
        newNotif.created_at = ins.rows[0].created_at || newNotif.created_at;
      }
    } catch (_) {}
  } else {
    fallbackNotifications.unshift(newNotif);
  }
};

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

    const now = new Date().toISOString();

    if (!isDbPlaceholder()) {
      const updateQuery = `
        UPDATE public.notifications
        SET is_read = true, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND (user_id::text = $2 OR user_id IS NULL)
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [notificationId, userId]).catch(() => ({ rows: [] as any[] }));

      if (result.rows.length === 0) {
        // Also update memory fallback
        const notif = fallbackNotifications.find((n) => n.id === notificationId);
        if (notif) {
          notif.is_read = true;
          notif.read_at = now;
          res.status(200).json({ success: true, message: 'Notification marked as read.', data: notif });
          return;
        }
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
      notification.read_at = now;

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
 * PUT /api/notifications/:id/toggle
 * Admin Only: Toggle read/unread status of any notification.
 */
export const toggleNotificationReadAdmin = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const notificationId = parseInt(req.params.id, 10);
    if (isNaN(notificationId) || notificationId <= 0) {
      res.status(400).json({ success: false, message: 'Valid notification ID is required.' });
      return;
    }

    const notif = fallbackNotifications.find((n) => n.id === notificationId);
    let targetStatus = req.body.is_read !== undefined ? Boolean(req.body.is_read) : notif ? !notif.is_read : true;
    const now = targetStatus ? new Date().toISOString() : null;

    if (notif) {
      notif.is_read = targetStatus;
      notif.read_at = now;
    }

    let dbRow: any = null;
    if (!isDbPlaceholder()) {
      try {
        await ensureNotificationsSchema();
        const dbRes = await pool.query(
          'UPDATE public.notifications SET is_read = $1, read_at = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
          [targetStatus, now, notificationId]
        );
        dbRow = dbRes.rows[0] || null;
      } catch (_) {}
    }

    res.status(200).json({
      success: true,
      message: `Notification marked as ${targetStatus ? 'read' : 'unread'}.`,
      data: dbRow || notif || { id: notificationId, is_read: targetStatus, read_at: now },
    });
  } catch (error: any) {
    console.error('❌ Error in toggleNotificationReadAdmin:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle notification status.',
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
 * Admin Only: Fetch all notifications permanently (never expires or auto-clears).
 */
export const getAllNotificationsAdmin = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const filter = (req.query.filter as string) || 'all'; // 'all' | 'unread' | 'read'

    // Check expiring/expired coupons when admin polls notifications (throttled every 30s)
    const { checkCouponsExpiryNotifications } = await import('./couponController.ts');
    await checkCouponsExpiryNotifications().catch(() => {});

    let rawList: any[] = [];

    if (!isDbPlaceholder()) {
      try {
        await ensureNotificationsSchema();

        const query = `
          SELECT id, user_id, type, title, message, is_read, read_at, link, metadata, created_at, updated_at
          FROM public.notifications
          WHERE COALESCE(type, '') NOT IN ('order_update', 'order_status_update')
            AND COALESCE(title, '') NOT ILIKE '%Order Status Updated%'
          ORDER BY created_at DESC
        `;
        const result = await pool.query(query);
        rawList = result.rows;
      } catch (_) {
        rawList = [...fallbackNotifications];
      }
    } else {
      rawList = [...fallbackNotifications];
    }

    // Merge in any in-memory notifications that are newer
    for (const mem of fallbackNotifications) {
      if (!rawList.some((r) => r.id === mem.id)) {
        rawList.unshift(mem);
      }
    }

    // Never expose customer order_update / order_status_update entries on the admin notifications feed
    rawList = rawList.filter(
      (n) =>
        n.type !== 'order_update' &&
        n.type !== 'order_status_update' &&
        !(n.title || '').toLowerCase().includes('order status updated')
    );

    rawList.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());

    // Enrich with link helper if missing
    const enriched = rawList.map((n) => {
      let resolvedLink = n.link;
      if (!resolvedLink) {
        if (n.type === 'low_stock' || n.type === 'out_of_stock') {
          resolvedLink = '/admin/products';
        } else if (n.type === 'coupon_expiring' || n.type === 'coupon_expired') {
          resolvedLink = '/admin/coupons';
        } else if (n.type === 'contact_message') {
          resolvedLink = '/admin/messages';
        } else if (n.type === 'review_created') {
          resolvedLink = '/admin/reviews';
        } else if (n.type === 'user_registration') {
          resolvedLink = n.user_id ? `/admin/customers?highlight=${n.user_id}` : '/admin/customers';
        } else if (n.type === 'order_placement') {
          resolvedLink = '/admin/orders';
        }
      }

      return {
        ...n,
        link: resolvedLink,
        is_read: Boolean(n.is_read),
      };
    });

    let filtered = enriched;
    if (filter === 'unread') {
      filtered = enriched.filter((n) => !n.is_read);
    } else if (filter === 'read') {
      filtered = enriched.filter((n) => n.is_read);
    }
    // 'all' and 'active' return all notifications without hiding any

    const unreadCount = enriched.filter((n) => !n.is_read).length;
    const readCount = enriched.filter((n) => n.is_read).length;

    res.status(200).json({
      success: true,
      data: filtered,
      counts: {
        total: enriched.length,
        active: enriched.length,
        unread: unreadCount,
        read: readCount,
        archived: 0,
      },
    });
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