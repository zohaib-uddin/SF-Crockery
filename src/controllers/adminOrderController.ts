import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { OrderStatus } from '../types/orders.ts';
import { fallbackOrders } from './orderController.ts';
import { fallbackNotifications, notifyAdmin } from './notificationController.ts';
import { fallbackProfiles } from './authController.ts';
import { fallbackProducts } from './productController.ts';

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
 * Format in-memory fallback orders safely for admin table
 */
const getFallbackAdminOrders = (
  page: number,
  limit: number,
  offset: number,
  status?: string,
  startDate?: string,
  endDate?: string,
  search?: string
) => {
  let filtered = [...fallbackOrders];

  if (status && ALLOWED_STATUSES.includes(status as OrderStatus)) {
    filtered = filtered.filter((o) => (o.status || '').toLowerCase() === status.toLowerCase());
  }

  if (startDate) {
    const start = new Date(startDate).getTime();
    if (!isNaN(start)) {
      filtered = filtered.filter((o) => new Date(o.created_at || '').getTime() >= start);
    }
  }

  if (endDate) {
    const end = new Date(endDate);
    if (endDate.length <= 10) end.setHours(23, 59, 59, 999);
    const endTime = end.getTime();
    if (!isNaN(endTime)) {
      filtered = filtered.filter((o) => new Date(o.created_at || '').getTime() <= endTime);
    }
  }

  if (search) {
    const lowerSearch = search.toLowerCase();
    filtered = filtered.filter((o) => {
      const orderNum = (o.order_number || (o as any).orderNumber || String(o.id || '')).toLowerCase();
      let addr: any = o.shipping_address;
      if (typeof addr === 'string') {
        try {
          addr = JSON.parse(addr);
        } catch (_) {}
      }
      const addrName = (addr?.fullName || addr?.full_name || '').toLowerCase();
      const addrEmail = (addr?.email || '').toLowerCase();
      const contactEmail = ((o as any).contact_email || '').toLowerCase();
      const invoiceId = (o.invoice_id || `INV-${(o.order_number || `SFC-${o.id}`).replace(/^S(?:FC|MC)-/i, '')}`).toLowerCase();

      const profile = Array.from(fallbackProfiles.values()).find(
        (p) => String(p.id) === String(o.user_id) || p.email?.toLowerCase() === String(o.user_id).toLowerCase()
      );
      const profName = (profile?.full_name || profile?.name || '').toLowerCase();
      const profEmail = (profile?.email || '').toLowerCase();

      return (
        orderNum.includes(lowerSearch) ||
        invoiceId.includes(lowerSearch) ||
        addrName.includes(lowerSearch) ||
        addrEmail.includes(lowerSearch) ||
        contactEmail.includes(lowerSearch) ||
        profName.includes(lowerSearch) ||
        profEmail.includes(lowerSearch)
      );
    });
  }

  filtered.sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  );

  const total = filtered.length;
  const paginated = filtered.slice(offset, offset + limit);

  const formattedOrders = paginated.map((o) => {
    let parsedAddress: any = o.shipping_address;
    if (typeof parsedAddress === 'string') {
      try {
        parsedAddress = JSON.parse(parsedAddress);
      } catch (_) {}
    }

    const profile = Array.from(fallbackProfiles.values()).find(
      (p) => String(p.id) === String(o.user_id) || p.email?.toLowerCase() === String(o.user_id).toLowerCase()
    );

    const custName =
      profile?.full_name ||
      profile?.name ||
      parsedAddress?.fullName ||
      parsedAddress?.full_name ||
      'Guest Customer';
    const custEmail = profile?.email || (o as any).contact_email || parsedAddress?.email || 'N/A';
    const custPhone = profile?.phone || 'Not provided';
    const invoiceId = o.invoice_id || `INV-${(o.order_number || `SFC-${o.id}`).replace(/^S(?:FC|MC)-/i, '')}`;

    return {
      id: o.id,
      orderNumber: o.order_number || (o as any).orderNumber || `SFC-${o.id}`,
      invoiceId,
      invoice_id: invoiceId,
      userId: o.user_id,
      status: o.status || 'processing',
      subtotal: Number(o.subtotal ?? o.total_amount ?? 0),
      discountAmount: Number(o.discount_amount ?? 0),
      discount_amount: Number(o.discount_amount ?? 0),
      couponCode: o.coupon_code || null,
      shippingFee: Number(o.shipping_fee ?? 0),
      shipping_fee: Number(o.shipping_fee ?? 0),
      totalAmount: Number(o.total_amount ?? o.subtotal ?? 0),
      total_amount: Number(o.total_amount ?? o.subtotal ?? 0),
      customer: {
        name: custName,
        email: custEmail,
        phone: custPhone,
      },
      contactEmail: (o as any).contact_email || parsedAddress?.email || custEmail,
      contactPhone: (o as any).contact_phone || parsedAddress?.phone || custPhone,
      step2Phone: (o as any).step2_phone || parsedAddress?.step2Phone || parsedAddress?.phone || 'N/A',
      isVerified: (o as any).is_verified !== false,
      shippingAddress: parsedAddress || {},
      billingAddress: o.billing_address || parsedAddress || {},
      paymentMethod: o.payment_method || 'Cash on Delivery',
      paymentStatus: o.payment_status || 'Pending',
      trackingId: o.tracking_id || null,
      notes: o.notes || null,
      items: Array.isArray(o.items) ? o.items : [],
      itemsCount: Array.isArray(o.items) && o.items.length > 0 ? o.items.length : 1,
      createdAt: o.created_at || new Date().toISOString(),
      updatedAt: o.updated_at || o.created_at || new Date().toISOString(),
    };
  });

  return { total, formattedOrders };
};

/**
 * GET /api/admin/orders
 * Admin Only: Advanced order filtering by status, date range, and search.
 */
export const getAdminOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
  const offset = (page - 1) * limit;

  const status = (req.query.status as string)?.trim().toLowerCase();
  const startDate = (req.query.startDate as string)?.trim();
  const endDate = (req.query.endDate as string)?.trim();
  const search = ((req.query.search || req.query.q || '') as string).trim();

  try {
    if (!isDbPlaceholder()) {
      try {
        const conditions: string[] = [];
        const values: any[] = [];
        let paramIndex = 1;

        // Status filter
        if (status && ALLOWED_STATUSES.includes(status as OrderStatus)) {
          conditions.push(`LOWER(o.status) = $${paramIndex}`);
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
          const end = new Date(endDate);
          if (endDate.length <= 10) {
            end.setHours(23, 59, 59, 999);
          }
          conditions.push(`o.created_at <= $${paramIndex}`);
          values.push(end.toISOString());
          paramIndex++;
        }

        // Ensure latest order columns exist
        await pool.query(`
          ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_id VARCHAR(100);
          ALTER TABLE orders ADD COLUMN IF NOT EXISTS billing_address JSONB;
          ALTER TABLE orders ADD COLUMN IF NOT EXISTS step2_phone VARCHAR(50);
          ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_full_name VARCHAR(255);
        `).catch(() => {});

        // Search filter: order_number, invoice_id, user name, email, contact email, shipping recipient
        if (search) {
          conditions.push(
            `(o.order_number ILIKE $${paramIndex}
              OR COALESCE(o.invoice_id, '') ILIKE $${paramIndex}
              OR u.email ILIKE $${paramIndex}
              OR u.name ILIKE $${paramIndex}
              OR COALESCE(o.contact_email, '') ILIKE $${paramIndex}
              OR COALESCE(o.shipping_full_name, '') ILIKE $${paramIndex}
              OR o.shipping_address->>'email' ILIKE $${paramIndex}
              OR o.shipping_address->>'fullName' ILIKE $${paramIndex}
              OR o.shipping_address->>'full_name' ILIKE $${paramIndex})`
          );
          values.push(`%${search}%`);
          paramIndex++;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Count total orders
        const countQuery = `
          SELECT COUNT(o.id)::int AS total
          FROM orders o
          LEFT JOIN users u ON (o.user_id = u.id::text OR LOWER(o.user_id) = LOWER(u.email))
          ${whereClause}
        `;
        const countResult = await pool.query(countQuery, values);
        const total = countResult.rows[0]?.total || 0;

        // Fetch orders with true customer profile separation, billing, and item aggregation
        const ordersQuery = `
          SELECT 
            o.id,
            o.order_number,
            COALESCE(o.invoice_id, 'INV-' || REPLACE(REPLACE(o.order_number, 'SFC-', ''), 'SMC-', '')) AS invoice_id,
            o.user_id,
            o.status,
            COALESCE(o.subtotal, 0) AS subtotal,
            COALESCE(o.discount_amount, 0) AS discount_amount,
            o.coupon_code,
            COALESCE(o.shipping_fee, 0) AS shipping_fee,
            COALESCE(o.total_amount, 0) AS total_amount,
            o.shipping_address,
            o.billing_address,
            o.payment_method,
            o.payment_status,
            o.tracking_id,
            o.notes,
            COALESCE(o.contact_email, o.shipping_address->>'email') AS contact_email,
            COALESCE(o.contact_phone, o.shipping_address->>'phone') AS contact_phone,
            COALESCE(o.step2_phone, o.shipping_address->>'step2Phone', o.shipping_address->>'phone') AS step2_phone,
            COALESCE(o.is_verified, true) AS is_verified,
            o.created_at,
            o.updated_at,
            u.id AS account_user_id,
            u.name AS profile_name,
            u.email AS profile_email,
            u.phone AS profile_phone,
            COUNT(oi.id)::int AS items_count,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', oi.id,
                  'product_id', oi.product_id,
                  'product_name', oi.product_name,
                  'product_image', oi.product_image,
                  'category_name', COALESCE(c.name, 'Crockery'),
                  'quantity', oi.quantity,
                  'price', oi.price
                )
              ) FILTER (WHERE oi.id IS NOT NULL),
              '[]'
            ) AS items
          FROM orders o
          LEFT JOIN users u ON (o.user_id = u.id::text OR LOWER(o.user_id) = LOWER(u.email))
          LEFT JOIN order_items oi ON o.id = oi.order_id
          LEFT JOIN products p ON oi.product_id = p.id
          LEFT JOIN categories c ON p.category_id = c.id
          ${whereClause}
          GROUP BY 
            o.id, o.order_number, o.invoice_id, o.user_id, o.status, o.subtotal, o.discount_amount,
            o.coupon_code, o.shipping_fee, o.total_amount, o.shipping_address, o.billing_address,
            o.payment_method, o.payment_status, o.tracking_id, o.notes,
            o.contact_email, o.contact_phone, o.step2_phone, o.is_verified,
            o.created_at, o.updated_at, u.id, u.name, u.email, u.phone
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

          let parsedBilling = row.billing_address || parsedAddress;
          if (typeof parsedBilling === 'string') {
            try {
              parsedBilling = JSON.parse(parsedBilling);
            } catch (_) {}
          }

          const customer = row.account_user_id
            ? {
                name: row.profile_name || parsedAddress?.fullName || 'Customer',
                email: row.profile_email || row.contact_email || 'N/A',
                phone: row.profile_phone || 'Not provided',
              }
            : {
                name: parsedAddress?.fullName || parsedAddress?.full_name || 'Guest Customer',
                email: row.contact_email || parsedAddress?.email || 'Guest',
                phone: row.contact_phone || parsedAddress?.phone || 'N/A',
              };

          return {
            id: row.id,
            orderNumber: row.order_number,
            invoiceId: row.invoice_id,
            invoice_id: row.invoice_id,
            userId: row.user_id,
            status: row.status,
            subtotal: Number.isFinite(Number(row.subtotal)) ? Number(row.subtotal) : 0,
            discountAmount: Number.isFinite(Number(row.discount_amount)) ? Number(row.discount_amount) : 0,
            discount_amount: Number.isFinite(Number(row.discount_amount)) ? Number(row.discount_amount) : 0,
            couponCode: row.coupon_code,
            shippingFee: Number.isFinite(Number(row.shipping_fee)) ? Number(row.shipping_fee) : 0,
            shipping_fee: Number.isFinite(Number(row.shipping_fee)) ? Number(row.shipping_fee) : 0,
            totalAmount: Number.isFinite(Number(row.total_amount)) ? Number(row.total_amount) : 0,
            total_amount: Number.isFinite(Number(row.total_amount)) ? Number(row.total_amount) : 0,
            contactEmail: row.contact_email || parsedAddress?.email || customer.email || 'N/A',
            contactPhone: row.contact_phone || parsedAddress?.phone || 'N/A',
            step2Phone: row.step2_phone || parsedAddress?.phone || 'N/A',
            isVerified: row.is_verified !== false,
            customer,
            shippingAddress: parsedAddress,
            billingAddress: parsedBilling,
            paymentMethod: row.payment_method || 'Cash on Delivery',
            paymentStatus: row.payment_status || 'Pending',
            trackingId: row.tracking_id,
            notes: row.notes,
            items: Array.isArray(row.items) ? row.items : [],
            itemsCount: row.items_count || 1,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          };
        });

        res.status(200).json({
          success: true,
          data: formattedOrders,
          meta: { page, limit, total },
        });
        return;
      } catch (dbError: any) {
        console.warn('⚠️ DB query error in getAdminOrders, using memory store fallback:', dbError.message);
      }
    }

    // Fallback store
    const { total, formattedOrders } = getFallbackAdminOrders(
      page,
      limit,
      offset,
      status,
      startDate,
      endDate,
      search
    );

    res.status(200).json({
      success: true,
      data: formattedOrders,
      meta: { page, limit, total },
    });
  } catch (error: any) {
    console.error('❌ Error in getAdminOrders:', error);
    // Never send 500: return empty list or fallback data with success
    const { total, formattedOrders } = getFallbackAdminOrders(page, limit, offset);
    res.status(200).json({
      success: true,
      data: formattedOrders,
      meta: { page, limit, total },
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
    const { status, tracking_id, payment_status, paymentStatus, customSubject, customMessage } = req.body;
    const effectivePaymentStatus = payment_status || paymentStatus;

    if (!id || id.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Order ID is required.',
      });
      return;
    }

    if (status && !ALLOWED_STATUSES.includes(status as OrderStatus)) {
      res.status(400).json({
        success: false,
        message: `Invalid order status. Allowed values: ${ALLOWED_STATUSES.join(', ')}`,
      });
      return;
    }

    const trimmedId = id.trim();
    const isNumeric = /^\d+$/.test(trimmedId);

    if (!isDbPlaceholder()) {
      try {
        let setClauses: string[] = ['updated_at = CURRENT_TIMESTAMP'];
        let params: any[] = [];
        let pIndex = 1;

        if (status) {
          setClauses.push(`status = $${pIndex++}`);
          params.push(status);
        }
        if (tracking_id !== undefined) {
          setClauses.push(`tracking_id = $${pIndex++}`);
          params.push(tracking_id ? tracking_id.trim() : null);
        }
        if (effectivePaymentStatus !== undefined) {
          setClauses.push(`payment_status = $${pIndex++}`);
          params.push(effectivePaymentStatus);
        }

        const idParam = pIndex++;
        params.push(isNumeric ? parseInt(trimmedId, 10) : trimmedId);

        const whereField = isNumeric ? 'id' : 'order_number';
        await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN DEFAULT false;').catch(() => {});
        await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count INTEGER DEFAULT 0;').catch(() => {});

        const updateQuery = `UPDATE orders SET ${setClauses.join(', ')} WHERE ${whereField} = $${idParam} RETURNING *`;

        const result = await pool.query(updateQuery, params);

        if (result.rows.length > 0) {
          const updatedOrder = result.rows[0];

          // Deduct stock strictly when BOTH status === 'delivered' AND payment_status === 'Paid'
          const finalDbStatus = String(updatedOrder.status || '').toLowerCase();
          const finalDbPayment = String(updatedOrder.payment_status || '').toLowerCase();
          if (finalDbStatus === 'delivered' && finalDbPayment === 'paid' && !updatedOrder.stock_deducted) {
            try {
              const itemsRes = await pool.query('SELECT product_id, quantity FROM order_items WHERE order_id = $1', [updatedOrder.id]);
              for (const it of itemsRes.rows) {
                if (it.product_id) {
                  const deductRes = await pool.query(
                    'UPDATE products SET stock_quantity = GREATEST(0, stock_quantity - $1), sold_count = COALESCE(sold_count, 0) + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, name, stock_quantity',
                    [Number(it.quantity || 1), it.product_id]
                  ).catch(() => ({ rows: [] }));

                  if (deductRes.rows && deductRes.rows.length > 0) {
                    const prod = deductRes.rows[0];
                    const rem = Number(prod.stock_quantity);
                    if (rem <= 0) {
                      notifyAdmin('out_of_stock', 'Out of Stock Alert', `You are out of stock — Product "${prod.name}" has 0 units left.`, null, { link: `/admin/products?highlight=${prod.id}` }).catch(() => {});
                    } else if (rem <= 3) {
                      notifyAdmin('low_stock', 'Low Stock Alert', `Product "${prod.name}" stock is running low (${rem} left).`, null, { link: `/admin/products?highlight=${prod.id}` }).catch(() => {});
                    }
                  }
                }
              }
              await pool.query('UPDATE orders SET stock_deducted = true WHERE id = $1', [updatedOrder.id]).catch(() => {});
              updatedOrder.stock_deducted = true;
            } catch (stockErr: any) {
              console.warn('⚠️ Error deducting stock on order delivery:', stockErr.message);
            }
          }

          if (status === 'shipped' || status === 'delivered') {
            const notificationTitle = 'Order Status Updated';
            const notificationMessage = `Your order #${updatedOrder.order_number} has been ${status}.`;

            try {
              await pool.query(
                `INSERT INTO notifications (user_id, type, title, message)
                 VALUES ($1, 'order_update', $2, $3)`,
                [updatedOrder.user_id || 'customer', notificationTitle, notificationMessage]
              );
            } catch (_) {}
          }

          if (typeof updatedOrder.shipping_address === 'string') {
            try {
              updatedOrder.shipping_address = JSON.parse(updatedOrder.shipping_address);
            } catch (_) {}
          }

          // Also update in fallbackOrders if present
          const memoryMatch = fallbackOrders.find(
            (o) => String(o.id) === trimmedId || o.order_number === trimmedId
          );
          if (memoryMatch) {
            if (status) memoryMatch.status = status as OrderStatus;
            if (tracking_id !== undefined) memoryMatch.tracking_id = tracking_id ? tracking_id.trim() : null;
            if (effectivePaymentStatus !== undefined) memoryMatch.payment_status = effectivePaymentStatus;
            const memFinalStatus = String(memoryMatch.status || '').toLowerCase();
            const memFinalPayment = String(memoryMatch.payment_status || '').toLowerCase();
            if (memFinalStatus === 'delivered' && memFinalPayment === 'paid' && !memoryMatch.stock_deducted) {
              memoryMatch.stock_deducted = true;
              if (Array.isArray(memoryMatch.items)) {
                for (const it of memoryMatch.items) {
                  const pid = (it as any).product_id || (it as any).productId;
                  const qty = Number((it as any).quantity || 1);
                  const p = fallbackProducts.find((fp) => fp.id === pid || String(fp.id) === String(pid));
                  if (p) {
                    p.stock_quantity = Math.max(0, (p.stock_quantity || 0) - qty);
                    p.sold_count = (p.sold_count || 0) + qty;
                    if (p.stock_quantity <= 0) {
                      notifyAdmin('out_of_stock', 'Out of Stock Alert', `You are out of stock — Product "${p.name}" has 0 units left.`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
                    } else if (p.stock_quantity <= 3) {
                      notifyAdmin('low_stock', 'Low Stock Alert', `Product "${p.name}" stock is running low (${p.stock_quantity} left).`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
                    }
                  }
                }
              }
            }
            memoryMatch.updated_at = new Date().toISOString();
          }

          // Dispatch status update email to the customer's contact email
          const targetEmail =
            updatedOrder.contact_email ||
            updatedOrder.shipping_address?.email ||
            (memoryMatch as any)?.contact_email;

          const custName =
            updatedOrder.shipping_address?.fullName ||
            updatedOrder.shipping_address?.full_name ||
            'Valued Customer';

          if (targetEmail && targetEmail.includes('@')) {
            import('../utils/emailService.ts').then(({ sendEmail, generateOrderStatusUpdateEmailHtml }) => {
              const subj = customSubject || `Order #${updatedOrder.order_number} Update: ${status || updatedOrder.status} - SF Crockery`;
              sendEmail(
                targetEmail,
                subj,
                generateOrderStatusUpdateEmailHtml(updatedOrder, status, effectivePaymentStatus, customMessage),
                {
                  type: 'order_status_update',
                  extraPayload: {
                    orderNumber: updatedOrder.order_number,
                    customerName: custName,
                    status: status || updatedOrder.status,
                    paymentStatus: effectivePaymentStatus || updatedOrder.payment_status,
                    trackingId: updatedOrder.tracking_id || undefined,
                    message: customMessage || '',
                    customMessage,
                  },
                }
              ).catch(() => {});
            }).catch(() => {});
          }

          res.status(200).json({
            success: true,
            message: `Order successfully updated.`,
            data: updatedOrder,
          });
          return;
        }
      } catch (dbErr: any) {
        console.warn('⚠️ DB update error in updateAdminOrderStatus, falling back to memory:', dbErr.message);
      }
    }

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

    if (status) order.status = status as OrderStatus;
    if (tracking_id !== undefined) {
      order.tracking_id = tracking_id ? tracking_id.trim() : null;
    }
    if (effectivePaymentStatus !== undefined) {
      order.payment_status = effectivePaymentStatus;
    }
    order.updated_at = new Date().toISOString();

    const fallbackStatus = String(order.status || '').toLowerCase();
    const fallbackPayment = String(order.payment_status || '').toLowerCase();
    if (fallbackStatus === 'delivered' && fallbackPayment === 'paid' && !order.stock_deducted) {
      order.stock_deducted = true;
      if (Array.isArray(order.items)) {
        for (const it of order.items) {
          const pid = (it as any).product_id || (it as any).productId;
          const qty = Number((it as any).quantity || 1);
          const p = fallbackProducts.find((fp) => fp.id === pid || String(fp.id) === String(pid));
          if (p) {
            p.stock_quantity = Math.max(0, (p.stock_quantity || 0) - qty);
            p.sold_count = (p.sold_count || 0) + qty;
            if (p.stock_quantity <= 0) {
              notifyAdmin('out_of_stock', 'Out of Stock Alert', `You are out of stock — Product "${p.name}" has 0 units left.`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
            } else if (p.stock_quantity <= 3) {
              notifyAdmin('low_stock', 'Low Stock Alert', `Product "${p.name}" stock is running low (${p.stock_quantity} left).`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
            }
          }
        }
      }
    }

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

    // Dispatch status update email for memory store fallback
    const memTargetEmail =
      (order as any).contact_email ||
      (order.shipping_address as any)?.email;

    const memCustName =
      (order.shipping_address as any)?.fullName ||
      (order.shipping_address as any)?.full_name ||
      'Valued Customer';

    if (memTargetEmail && memTargetEmail.includes('@')) {
      import('../utils/emailService.ts').then(({ sendEmail, generateOrderStatusUpdateEmailHtml }) => {
        const subj = customSubject || `Order #${order.order_number} Update: ${status || order.status} - SF Crockery`;
        sendEmail(
          memTargetEmail,
          subj,
          generateOrderStatusUpdateEmailHtml(order, status, effectivePaymentStatus, customMessage),
          {
            type: 'order_status_update',
            extraPayload: {
              orderNumber: order.order_number,
              customerName: memCustName,
              status: status || order.status,
              paymentStatus: effectivePaymentStatus || order.payment_status,
              trackingId: order.tracking_id || undefined,
              message: customMessage || '',
              customMessage,
            },
          }
        ).catch(() => {});
      }).catch(() => {});
    }

    res.status(200).json({
      success: true,
      message: `Order status and payment status successfully updated.`,
      data: order,
    });
  } catch (error: any) {
    console.error('❌ Error in updateAdminOrderStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status. Internal server error.',
    });
  }
};

/**
 * GET /api/admin/orders/:id
 * Admin Only: Fetch full order details by ID or order_number for the dedicated order details page.
 */
export const getAdminOrderById = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!id || id.trim() === '') {
      res.status(400).json({ success: false, message: 'Order ID is required.' });
      return;
    }

    const trimmedId = id.trim();
    const isNumeric = /^\d+$/.test(trimmedId);

    if (!isDbPlaceholder()) {
      try {
        const orderQuery = `
          SELECT 
            o.id,
            o.order_number,
            COALESCE(o.invoice_id, 'INV-' || REPLACE(REPLACE(o.order_number, 'SFC-', ''), 'SMC-', '')) AS invoice_id,
            o.user_id,
            o.status,
            COALESCE(o.subtotal, 0) AS subtotal,
            COALESCE(o.discount_amount, 0) AS discount_amount,
            o.coupon_code,
            COALESCE(o.shipping_fee, 0) AS shipping_fee,
            COALESCE(o.total_amount, 0) AS total_amount,
            o.shipping_address,
            o.billing_address,
            COALESCE(o.contact_email, o.shipping_address->>'email') AS contact_email,
            COALESCE(o.contact_phone, o.shipping_address->>'phone') AS contact_phone,
            COALESCE(o.step2_phone, o.shipping_address->>'step2Phone', o.shipping_address->>'phone') AS step2_phone,
            COALESCE(o.is_verified, true) AS is_verified,
            o.payment_method,
            o.payment_status,
            o.tracking_id,
            o.notes,
            o.created_at,
            o.updated_at,
            u.id AS account_user_id,
            u.name AS profile_name,
            u.email AS profile_email,
            u.phone AS profile_phone
          FROM orders o
          LEFT JOIN users u ON (o.user_id = u.id::text OR LOWER(o.user_id) = LOWER(u.email))
          WHERE ${isNumeric ? '(o.id = $1 OR o.order_number = $2)' : 'o.order_number = $1'}
        `;

        const params = isNumeric ? [parseInt(trimmedId, 10), trimmedId] : [trimmedId];
        const orderRes = await pool.query(orderQuery, params);

        if (orderRes.rows.length > 0) {
          const row = orderRes.rows[0];

          // Fetch order items with category name
          const itemsRes = await pool.query(
            `SELECT oi.*,
                    COALESCE(c.name, 'Crockery') AS category_name,
                    COALESCE(c.name, 'Crockery') AS category
             FROM order_items oi
             LEFT JOIN products p ON oi.product_id = p.id
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE oi.order_id = $1
             ORDER BY oi.id ASC`,
            [row.id]
          );

          let parsedAddress = row.shipping_address;
          if (typeof parsedAddress === 'string') {
            try {
              parsedAddress = JSON.parse(parsedAddress);
            } catch (_) {}
          }

          let parsedBillingAddress = row.billing_address || parsedAddress;
          if (typeof parsedBillingAddress === 'string') {
            try {
              parsedBillingAddress = JSON.parse(parsedBillingAddress);
            } catch (_) {}
          }

          const customer = row.account_user_id
            ? {
                name: row.profile_name || parsedAddress?.fullName || 'Customer',
                email: row.profile_email || row.contact_email || 'N/A',
                phone: row.profile_phone || 'Not provided',
              }
            : {
                name: parsedAddress?.fullName || parsedAddress?.full_name || 'Guest Customer',
                email: row.contact_email || parsedAddress?.email || 'Guest',
                phone: row.contact_phone || parsedAddress?.phone || 'N/A',
              };

          const formatted = {
            id: row.id,
            orderNumber: row.order_number,
            order_number: row.order_number,
            invoiceId: row.invoice_id,
            invoice_id: row.invoice_id,
            userId: row.user_id,
            user_id: row.user_id,
            status: row.status,
            subtotal: Number.isFinite(Number(row.subtotal)) ? Number(row.subtotal) : 0,
            discountAmount: Number.isFinite(Number(row.discount_amount)) ? Number(row.discount_amount) : 0,
            discount_amount: Number.isFinite(Number(row.discount_amount)) ? Number(row.discount_amount) : 0,
            couponCode: row.coupon_code,
            coupon_code: row.coupon_code,
            shippingFee: Number.isFinite(Number(row.shipping_fee)) ? Number(row.shipping_fee) : 0,
            shipping_fee: Number.isFinite(Number(row.shipping_fee)) ? Number(row.shipping_fee) : 0,
            totalAmount: Number.isFinite(Number(row.total_amount)) ? Number(row.total_amount) : 0,
            total_amount: Number.isFinite(Number(row.total_amount)) ? Number(row.total_amount) : 0,
            contactEmail: row.contact_email || parsedAddress?.email || customer.email || 'N/A',
            contact_email: row.contact_email || parsedAddress?.email || customer.email || 'N/A',
            contactPhone: row.contact_phone || parsedAddress?.phone || 'N/A',
            contact_phone: row.contact_phone || parsedAddress?.phone || 'N/A',
            step2Phone: row.step2_phone || parsedAddress?.phone || 'N/A',
            step2_phone: row.step2_phone || parsedAddress?.phone || 'N/A',
            isVerified: row.is_verified !== false,
            is_verified: row.is_verified !== false,
            customer,
            shippingAddress: parsedAddress,
            shipping_address: parsedAddress,
            billingAddress: parsedBillingAddress,
            billing_address: parsedBillingAddress,
            paymentMethod: row.payment_method || 'Cash on Delivery',
            payment_method: row.payment_method || 'Cash on Delivery',
            paymentStatus: row.payment_status || 'Pending',
            payment_status: row.payment_status || 'Pending',
            trackingId: row.tracking_id,
            tracking_id: row.tracking_id,
            notes: row.notes,
            items: itemsRes.rows,
            createdAt: row.created_at,
            created_at: row.created_at,
            updatedAt: row.updated_at,
            updated_at: row.updated_at,
          };

          res.status(200).json({ success: true, data: formatted });
          return;
        }
      } catch (dbErr: any) {
        console.warn('⚠️ DB fetch error in getAdminOrderById, checking memory fallback:', dbErr.message);
      }
    }

    // In-memory fallback
    const match = fallbackOrders.find(
      (o) =>
        (isNumeric && o.id === parseInt(trimmedId, 10)) ||
        o.order_number === trimmedId ||
        String(o.order_number).toLowerCase() === trimmedId.toLowerCase() ||
        String(o.id) === trimmedId
    );

    if (match) {
      let parsedAddress: any = match.shipping_address;
      if (typeof parsedAddress === 'string') {
        try {
          parsedAddress = JSON.parse(parsedAddress);
        } catch (_) {}
      }

      const profile = Array.from(fallbackProfiles.values()).find(
        (p) => String(p.id) === String(match.user_id) || p.email?.toLowerCase() === String(match.user_id).toLowerCase()
      );

      const custName =
        profile?.full_name ||
        profile?.name ||
        parsedAddress?.fullName ||
        parsedAddress?.full_name ||
        'Guest Customer';
      const custEmail = profile?.email || (match as any).contact_email || parsedAddress?.email || 'N/A';
      const custPhone = profile ? (profile.phone || 'Not provided') : ((match as any).contact_phone || parsedAddress?.phone || 'N/A');
      const invoiceId = match.invoice_id || `INV-${(match.order_number || `SFC-${match.id}`).replace(/^S(?:FC|MC)-/i, '')}`;

      const formatted = {
        ...match,
        id: match.id,
        orderNumber: match.order_number,
        order_number: match.order_number,
        invoiceId,
        invoice_id: invoiceId,
        subtotal: Number(match.subtotal ?? match.total_amount ?? 0),
        discountAmount: Number(match.discount_amount ?? 0),
        discount_amount: Number(match.discount_amount ?? 0),
        shippingFee: Number(match.shipping_fee ?? 0),
        shipping_fee: Number(match.shipping_fee ?? 0),
        totalAmount: Number(match.total_amount ?? 0),
        total_amount: Number(match.total_amount ?? 0),
        contactEmail: (match as any).contact_email || parsedAddress?.email || custEmail,
        contact_email: (match as any).contact_email || parsedAddress?.email || custEmail,
        contactPhone: (match as any).contact_phone || parsedAddress?.phone || custPhone,
        contact_phone: (match as any).contact_phone || parsedAddress?.phone || custPhone,
        step2Phone: (match as any).step2_phone || parsedAddress?.step2Phone || parsedAddress?.phone || 'N/A',
        step2_phone: (match as any).step2_phone || parsedAddress?.step2Phone || parsedAddress?.phone || 'N/A',
        isVerified: (match as any).is_verified !== false,
        is_verified: (match as any).is_verified !== false,
        customer: {
          name: custName,
          email: custEmail,
          phone: custPhone,
        },
        shippingAddress: parsedAddress || {},
        shipping_address: parsedAddress || {},
        billingAddress: match.billing_address || parsedAddress || {},
        billing_address: match.billing_address || parsedAddress || {},
        paymentMethod: match.payment_method || 'Cash on Delivery',
        payment_method: match.payment_method || 'Cash on Delivery',
        paymentStatus: match.payment_status || 'Pending',
        payment_status: match.payment_status || 'Pending',
        trackingId: match.tracking_id || null,
        tracking_id: match.tracking_id || null,
        items: match.items || [],
        createdAt: match.created_at || new Date().toISOString(),
        created_at: match.created_at || new Date().toISOString(),
      };

      res.status(200).json({ success: true, data: formatted });
      return;
    }

    res.status(404).json({ success: false, message: 'Order not found.' });
  } catch (error: any) {
    console.error('❌ Error in getAdminOrderById:', error);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * DELETE /api/admin/orders/:id
 * Admin Only: Permanently delete an order and its associated line items.
 */
export const deleteAdminOrder = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!id || id.trim() === '') {
      res.status(400).json({ success: false, message: 'Order ID is required.' });
      return;
    }

    const trimmedId = id.trim();
    const isNumeric = /^\d+$/.test(trimmedId);

    if (!isDbPlaceholder()) {
      try {
        let orderIdNum: number | null = null;
        if (isNumeric) {
          orderIdNum = parseInt(trimmedId, 10);
        } else {
          const findRes = await pool.query('SELECT id FROM orders WHERE order_number = $1', [trimmedId]);
          if (findRes.rows.length > 0) {
            orderIdNum = findRes.rows[0].id;
          }
        }

        if (orderIdNum) {
          await pool.query('DELETE FROM order_items WHERE order_id = $1', [orderIdNum]);
          await pool.query('DELETE FROM orders WHERE id = $1', [orderIdNum]);
        } else {
          await pool.query('DELETE FROM orders WHERE order_number = $1', [trimmedId]);
        }
      } catch (dbErr: any) {
        console.warn('⚠️ DB delete order error, deleting from memory:', dbErr.message);
      }
    }

    // Always remove from memory fallback
    const memIdx = fallbackOrders.findIndex(
      (o) => (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId || String(o.id) === trimmedId
    );
    if (memIdx !== -1) {
      fallbackOrders.splice(memIdx, 1);
    }

    res.status(200).json({
      success: true,
      message: 'Order and associated items successfully deleted.',
    });
  } catch (error: any) {
    console.error('❌ Error in deleteAdminOrder:', error);
    res.status(500).json({ success: false, message: 'Failed to delete order. Internal server error.' });
  }
};

/**
 * POST /api/admin/orders/:id/send-email
 * Admin Only: Automated email dispatch to customer's verified checkout email address.
 */
export const sendOrderEmailAdmin = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { customSubject, customMessage } = req.body || {};

    if (!id || id.trim() === '') {
      res.status(400).json({ success: false, message: 'Order ID is required.' });
      return;
    }

    const trimmedId = id.trim();
    const isNumeric = /^\d+$/.test(trimmedId);

    let targetOrder: any = null;

    if (!isDbPlaceholder()) {
      try {
        const orderQuery = isNumeric
          ? `SELECT o.*, u.email AS user_email, u.name AS user_name
             FROM orders o
             LEFT JOIN users u ON (o.user_id = u.id::text OR o.user_id = u.email)
             WHERE (o.id = $1 OR o.order_number = $2)`
          : `SELECT o.*, u.email AS user_email, u.name AS user_name
             FROM orders o
             LEFT JOIN users u ON (o.user_id = u.id::text OR o.user_id = u.email)
             WHERE o.order_number = $1`;
        const queryParams = isNumeric ? [parseInt(trimmedId, 10), trimmedId] : [trimmedId];
        const resDb = await pool.query(orderQuery, queryParams);
        if (resDb.rows.length > 0) {
          targetOrder = resDb.rows[0];
          if (typeof targetOrder.shipping_address === 'string') {
            try {
              targetOrder.shipping_address = JSON.parse(targetOrder.shipping_address);
            } catch (_) {}
          }
        }
      } catch (dbErr: any) {
        console.warn('⚠️ DB fetch error in sendOrderEmailAdmin:', dbErr.message);
      }
    }

    if (!targetOrder) {
      targetOrder = fallbackOrders.find(
        (o) =>
          (isNumeric && o.id === parseInt(trimmedId, 10)) ||
          o.order_number === trimmedId ||
          String(o.order_number).toLowerCase() === trimmedId.toLowerCase() ||
          String(o.id) === trimmedId
      );
    }

    if (!targetOrder) {
      res.status(404).json({ success: false, message: 'Order not found.' });
      return;
    }

    let parsedAddr: any = targetOrder.shipping_address;
    if (typeof parsedAddr === 'string') {
      try {
        parsedAddr = JSON.parse(parsedAddr);
      } catch (_) {
        parsedAddr = {};
      }
    }

    // Prioritize the verified checkout Step 1 contact/shipping email
    const recipientEmail =
      targetOrder.contact_email ||
      targetOrder.contactEmail ||
      parsedAddr?.email ||
      targetOrder.user_email ||
      targetOrder.customer?.email;

    if (!recipientEmail || !String(recipientEmail).includes('@')) {
      res.status(400).json({
        success: false,
        message: 'No verified customer email address found on this order.',
      });
      return;
    }

    const { sendEmail, generateOrderStatusUpdateEmailHtml } = await import('../utils/emailService.ts');

    const statusLabel = (targetOrder.status || 'pending').toUpperCase();
    const paymentLabel = targetOrder.payment_status || targetOrder.paymentStatus || 'Pending';

    const subject =
      customSubject ||
      `Order #${targetOrder.order_number} Update: ${statusLabel} (Payment: ${paymentLabel}) - SF Crockery`;

    const messageText =
      customMessage ||
      `This is an official status update regarding your SF Crockery order #${targetOrder.order_number}. Current order status: ${statusLabel}. Payment status: ${paymentLabel}.`;

    const emailHtml = generateOrderStatusUpdateEmailHtml(
      targetOrder,
      targetOrder.status,
      paymentLabel,
      messageText
    );

    const custName =
      parsedAddr?.fullName ||
      parsedAddr?.full_name ||
      targetOrder.user_name ||
      targetOrder.customer?.name ||
      'Valued Customer';

    const emailSent = await sendEmail(String(recipientEmail).trim(), subject, emailHtml, {
      type: 'order_status_update',
      extraPayload: {
        orderNumber: targetOrder.order_number,
        customerName: custName,
        status: targetOrder.status,
        paymentStatus: paymentLabel,
        trackingId: targetOrder.tracking_id || undefined,
        message: messageText,
        customMessage: messageText,
      },
    });

    if (!emailSent) {
      res.status(500).json({
        success: false,
        message: `Failed to dispatch email to ${recipientEmail}. Check Apps Script / SMTP configuration.`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Notification email successfully dispatched to ${recipientEmail}.`,
      data: { sent: emailSent, recipient: recipientEmail },
    });
  } catch (error: any) {
    console.error('❌ Error in sendOrderEmailAdmin:', error);
    res.status(500).json({ success: false, message: 'Failed to send customer email.' });
  }
};
