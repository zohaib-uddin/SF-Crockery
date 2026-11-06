import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { OrderStatus } from '../types/orders.ts';
import { fallbackOrders } from './orderController.ts';
import { fallbackNotifications } from './notificationController.ts';
import { fallbackProfiles } from './authController.ts';

const ALLOWED_STATUSES: OrderStatus[] = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/admin/orders
 * Admin Only: Advanced order filtering by status, date range, and search (order_number or customer email).
 */
export const getAdminOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
    const offset = (page - 1) * limit;

    const status = (req.query.status as string)?.trim().toLowerCase();
    const startDate = (req.query.startDate as string)?.trim();
    const endDate = (req.query.endDate as string)?.trim();
    const search = ((req.query.search || req.query.q || '') as string).trim();

    if (!isDbPlaceholder()) {
      const conditions: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      // Status filter
      if (status && ALLOWED_STATUSES.includes(status as OrderStatus)) {
        conditions.push(`o.status = $${paramIndex}`);
        values.push(status);
        paramIndex++;
      }

      // Date range filter
      if (startDate) {
        conditions.push(`o.created_at >= $${paramIndex}`);
        values.push(new Date(startDate).toISOString());
        paramIndex++;
      }

      if (endDate) {
        // Set to end of the day if date only string
        const end = new Date(endDate);
        if (endDate.length <= 10) {
          end.setHours(23, 59, 59, 999);
        }
        conditions.push(`o.created_at <= $${paramIndex}`);
        values.push(end.toISOString());
        paramIndex++;
      }

      // Search filter (order_number OR customer email OR shipping_address email)
      if (search) {
        conditions.push(
          `(o.order_number ILIKE $${paramIndex} OR p.email ILIKE $${paramIndex} OR p.full_name ILIKE $${paramIndex} OR o.shipping_address->>'email' ILIKE $${paramIndex})`
        );
        values.push(`%${search}%`);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Count total orders
      const countQuery = `
        SELECT COUNT(o.id)::int AS total
        FROM public.orders o
        LEFT JOIN public.profiles p ON (o.user_id = p.id::text OR o.user_id = p.clerk_id)
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, values);
      const total = countResult.rows[0]?.total || 0;

      // Fetch orders with customer details and item counts in a single query
      const ordersQuery = `
        SELECT 
          o.id,
          o.order_number,
          o.user_id,
          o.status,
          o.subtotal,
          o.discount_amount,
          o.coupon_code,
          o.shipping_fee,
          o.total_amount,
          o.shipping_address,
          o.payment_method,
          o.payment_status,
          o.tracking_id,
          o.notes,
          o.created_at,
          o.updated_at,
          p.full_name AS customer_name,
          p.email AS customer_email,
          p.phone AS customer_phone,
          COUNT(oi.id)::int AS items_count
        FROM public.orders o
        LEFT JOIN public.profiles p ON (o.user_id = p.id::text OR o.user_id = p.clerk_id)
        LEFT JOIN public.order_items oi ON o.id = oi.order_id
        ${whereClause}
        GROUP BY 
          o.id, o.order_number, o.user_id, o.status, o.subtotal, o.discount_amount,
          o.coupon_code, o.shipping_fee, o.total_amount, o.shipping_address,
          o.payment_method, o.payment_status, o.tracking_id, o.notes,
          o.created_at, o.updated_at, p.full_name, p.email, p.phone
        ORDER BY o.created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      const ordersResult = await pool.query(ordersQuery, [...values, limit, offset]);

      const formattedOrders = ordersResult.rows.map((row) => {
        let parsedAddress = row.shipping_address;
        if (typeof parsedAddress === 'string') {
          try {
            parsedAddress = JSON.parse(parsedAddress);
          } catch (_) {}
        }

        return {
          id: row.id,
          orderNumber: row.order_number,
          userId: row.user_id,
          status: row.status,
          subtotal: parseFloat(row.subtotal),
          discountAmount: parseFloat(row.discount_amount || 0),
          couponCode: row.coupon_code,
          shippingFee: parseFloat(row.shipping_fee || 0),
          totalAmount: parseFloat(row.total_amount),
          customer: {
            name: row.customer_name || parsedAddress?.full_name || 'Guest / Customer',
            email: row.customer_email || parsedAddress?.email || 'N/A',
            phone: row.customer_phone || parsedAddress?.phone || 'N/A',
          },
          shippingAddress: parsedAddress,
          paymentMethod: row.payment_method,
          paymentStatus: row.payment_status,
          trackingId: row.tracking_id,
          notes: row.notes,
          itemsCount: row.items_count,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      });

      res.status(200).json({
        success: true,
        data: formattedOrders,
        meta: {
          page,
          limit,
          total,
        },
      });
    } else {
      // In-memory fallback
      let filtered = [...fallbackOrders];

      if (status && ALLOWED_STATUSES.includes(status as OrderStatus)) {
        filtered = filtered.filter((o) => o.status === status);
      }

      if (startDate) {
        const start = new Date(startDate).getTime();
        filtered = filtered.filter((o) => new Date(o.created_at || '').getTime() >= start);
      }

      if (endDate) {
        const end = new Date(endDate);
        if (endDate.length <= 10) end.setHours(23, 59, 59, 999);
        filtered = filtered.filter((o) => new Date(o.created_at || '').getTime() <= end.getTime());
      }

      if (search) {
        const lowerSearch = search.toLowerCase();
        filtered = filtered.filter((o) => {
          const profile = Array.from(fallbackProfiles.values()).find(
            (p) => p.id === o.user_id || p.email === o.user_id
          );
          return (
            o.order_number.toLowerCase().includes(lowerSearch) ||
            o.shipping_address?.full_name?.toLowerCase().includes(lowerSearch) ||
            o.shipping_address?.email?.toLowerCase().includes(lowerSearch) ||
            profile?.email?.toLowerCase().includes(lowerSearch) ||
            profile?.full_name?.toLowerCase().includes(lowerSearch)
          );
        });
      }

      filtered.sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );

      const total = filtered.length;
      const paginated = filtered.slice(offset, offset + limit);

      const formattedOrders = paginated.map((o) => {
        const profile = Array.from(fallbackProfiles.values()).find(
          (p) => p.id === o.user_id || p.email === o.user_id
        );

        return {
          id: o.id,
          orderNumber: o.order_number,
          userId: o.user_id,
          status: o.status,
          subtotal: o.subtotal,
          discountAmount: o.discount_amount,
          couponCode: o.coupon_code,
          shippingFee: o.shipping_fee,
          totalAmount: o.total_amount,
          customer: {
            name: profile?.full_name || o.shipping_address?.full_name || 'Customer',
            email: profile?.email || o.shipping_address?.email || 'N/A',
            phone: profile?.phone || o.shipping_address?.phone || 'N/A',
          },
          shippingAddress: o.shipping_address,
          paymentMethod: o.payment_method,
          paymentStatus: o.payment_status,
          trackingId: o.tracking_id,
          notes: o.notes,
          itemsCount: o.items?.length || 1,
          createdAt: o.created_at,
          updatedAt: o.updated_at,
        };
      });

      res.status(200).json({
        success: true,
        data: formattedOrders,
        meta: {
          page,
          limit,
          total,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getAdminOrders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve orders. Internal server error.',
    });
  }
};

/**
 * PUT /api/admin/orders/:id/status
 * Admin Only: Update an order status and trigger in-app notification when updated to shipped or delivered.
 */
export const updateAdminOrderStatus = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, tracking_id } = req.body;

    if (!id || id.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Order ID is required.',
      });
      return;
    }

    if (!status || !ALLOWED_STATUSES.includes(status as OrderStatus)) {
      res.status(400).json({
        success: false,
        message: `Invalid order status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`,
      });
      return;
    }

    const trimmedId = id.trim();
    const isNumeric = /^\d+$/.test(trimmedId);

    if (!isDbPlaceholder()) {
      let updateQuery: string;
      let params: any[];

      if (tracking_id !== undefined) {
        updateQuery = isNumeric
          ? `UPDATE public.orders SET status = $1, tracking_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *`
          : `UPDATE public.orders SET status = $1, tracking_id = $2, updated_at = CURRENT_TIMESTAMP WHERE order_number = $3 RETURNING *`;
        params = [status, tracking_id ? tracking_id.trim() : null, isNumeric ? parseInt(trimmedId, 10) : trimmedId];
      } else {
        updateQuery = isNumeric
          ? `UPDATE public.orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`
          : `UPDATE public.orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE order_number = $2 RETURNING *`;
        params = [status, isNumeric ? parseInt(trimmedId, 10) : trimmedId];
      }

      const result = await pool.query(updateQuery, params);

      if (result.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Order not found.',
        });
        return;
      }

      const updatedOrder = result.rows[0];

      // Notification Trigger Logic:
      // When status is updated to 'shipped' or 'delivered', automatically insert a record into notifications table
      if (status === 'shipped' || status === 'delivered') {
        const notificationTitle = 'Order Status Updated';
        const notificationMessage = `Your order #${updatedOrder.order_number} has been ${status}.`;

        // Check if user_id is a valid UUID or find corresponding profile
        try {
          const profileRes = await pool.query(
            'SELECT id FROM public.profiles WHERE id::text = $1 OR clerk_id = $1 LIMIT 1',
            [updatedOrder.user_id]
          );

          const targetUserId = profileRes.rows[0]?.id || null;

          if (targetUserId) {
            await pool.query(
              `INSERT INTO public.notifications (user_id, type, title, message)
               VALUES ($1, 'order_update', $2, $3)`,
              [targetUserId, notificationTitle, notificationMessage]
            );
          }
        } catch (notifErr) {
          console.error('⚠️ Could not insert order status notification into database:', notifErr);
        }
      }

      if (typeof updatedOrder.shipping_address === 'string') {
        try {
          updatedOrder.shipping_address = JSON.parse(updatedOrder.shipping_address);
        } catch (_) {}
      }

      res.status(200).json({
        success: true,
        message: `Order status successfully updated to '${status}'.`,
        data: updatedOrder,
      });
    } else {
      // In-memory fallback
      const order = fallbackOrders.find(
        (o) => (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId
      );

      if (!order) {
        res.status(404).json({
          success: false,
          message: 'Order not found.',
        });
        return;
      }

      order.status = status as OrderStatus;
      if (tracking_id !== undefined) {
        order.tracking_id = tracking_id ? tracking_id.trim() : null;
      }
      order.updated_at = new Date().toISOString();

      // Trigger fallback notification
      if (status === 'shipped' || status === 'delivered') {
        fallbackNotifications.unshift({
          id: Date.now(),
          user_id: order.user_id,
          type: 'order_update',
          title: 'Order Status Updated',
          message: `Your order #${order.order_number} has been ${status}.`,
          is_read: false,
          created_at: new Date().toISOString(),
        });
      }

      res.status(200).json({
        success: true,
        message: `Order status successfully updated to '${status}'.`,
        data: order,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in updateAdminOrderStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status. Internal server error.',
    });
  }
};
