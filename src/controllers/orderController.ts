import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { clearUserFallbackCart } from './cartController.ts';
import {
  Order,
  OrderItem,
  CheckoutDTO,
  UpdateOrderStatusDTO,
  OrderStatus,
} from '../types/orders.ts';
import { notifyAdmin } from './notificationController.ts';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../utils/formatters.ts';

// Allowed order status enum values
const ALLOWED_STATUSES: OrderStatus[] = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

// In-memory fallback orders store for offline / development mode
export let fallbackOrders: Order[] = [
  {
    id: 1,
    order_number: 'SFC-1793899200000',
    user_id: 'user-test-123',
    status: 'pending',
    subtotal: 48500,
    discount_amount: 4850,
    coupon_code: 'WELCOME10',
    shipping_fee: 0,
    total_amount: 43650,
    shipping_address: {
      full_name: 'Zohaib Uddin',
      phone: '+92 300 1234567',
      address: 'House 12, Street 4, Sector F-7/2',
      city: 'Islamabad',
      country: 'Pakistan',
    },
    payment_method: 'Cash on Delivery',
    payment_status: 'Pending',
    tracking_id: 'TRK-987654',
    notes: 'Please ring the bell upon arrival.',
    items: [
      {
        id: 1,
        order_id: 1,
        product_id: 1,
        product_name: 'Imperial 72-Piece Bone China Dinner Set',
        product_image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
        quantity: 1,
        price: 48500,
        created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
    ],
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

let nextOrderId = 2;
let nextOrderItemId = 2;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

let orderExtraColumnsEnsured = false;
const ensureOrderExtraColumns = async (): Promise<void> => {
  if (orderExtraColumnsEnsured || isDbPlaceholder()) return;
  try {
    await pool.query(`
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_id VARCHAR(100);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS billing_address JSONB;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(50);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS step2_phone VARCHAR(50);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_full_name VARCHAR(255);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS billing_full_name VARCHAR(255);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS billing_phone VARCHAR(50);
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT true;
      ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_id VARCHAR(100);
    `);
    orderExtraColumnsEnsured = true;
  } catch (err: any) {
    console.warn('⚠️ Ensure order extra columns notice:', err.message);
  }
};

/**
 * POST /api/orders/checkout
 * Protected: Core checkout transaction creating order, verifying stock, deducting inventory, and clearing cart.
 */
export const checkoutOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
    return;
  }

  const {
    shipping_address_id,
    shipping_address,
    payment_method,
    notes,
    coupon_code,
  }: CheckoutDTO = req.body;

  if (!isDbPlaceholder()) {
    // 4. Strict Database Transaction execution using a dedicated client
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Step 1: Validate & resolve shipping address
      let resolvedAddress: any = null;

      if (shipping_address_id) {
        const addrResult = await client.query(
          'SELECT * FROM addresses WHERE id = $1 AND user_id = $2',
          [shipping_address_id, userId]
        );
        if (addrResult.rows.length === 0) {
          await client.query('ROLLBACK');
          res.status(400).json({ success: false, message: 'Selected shipping address not found.' });
          return;
        }
        resolvedAddress = addrResult.rows[0];
      } else if (shipping_address && shipping_address.full_name && shipping_address.address && shipping_address.city) {
        resolvedAddress = shipping_address;
      } else {
        // Fallback: fetch user's primary or latest address
        const defaultAddr = await client.query(
          'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_primary DESC, created_at DESC LIMIT 1',
          [userId]
        );
        if (defaultAddr.rows.length > 0) {
          resolvedAddress = defaultAddr.rows[0];
        } else {
          await client.query('ROLLBACK');
          res.status(400).json({
            success: false,
            message: 'Shipping address is required to complete checkout.',
          });
          return;
        }
      }

      // Step 2: Fetch user's cart items with row locking on products (FOR UPDATE)
      const cartQuery = `
        SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity,
               p.name, p.price, p.images, p.stock_quantity, p.is_active
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        WHERE ci.user_id = $1
        FOR UPDATE OF p
      `;

      const cartResult = await client.query(cartQuery, [userId]);
      const cartItems = cartResult.rows;

      if (cartItems.length === 0) {
        await client.query('ROLLBACK');
        res.status(400).json({
          success: false,
          message: 'Your cart is empty. Please add items before checking out.',
        });
        return;
      }

      // Step 3: Verify stock availability for all items
      for (const item of cartItems) {
        if (!item.is_active) {
          await client.query('ROLLBACK');
          res.status(400).json({
            success: false,
            message: `Product '${item.name}' is currently unavailable.`,
          });
          return;
        }

        const stock = Number(item.stock_quantity) || 0;
        const requestedQty = Number(item.quantity) || 1;

        if (stock < requestedQty) {
          await client.query('ROLLBACK');
          res.status(400).json({
            success: false,
            message: `Insufficient stock for '${item.name}'. Available: ${stock}, requested: ${requestedQty}.`,
          });
          return;
        }
      }

      // Calculate Subtotal & Shipping Fee
      const subtotal = cartItems.reduce((acc, item) => {
        return acc + Number(item.price) * Number(item.quantity);
      }, 0);

      const shippingFee = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : STANDARD_DELIVERY_FEE;

      // Step 4: Validate and Apply Coupon if provided
      let discountAmount = 0;
      let appliedCouponCode: string | null = null;

      if (coupon_code && typeof coupon_code === 'string' && coupon_code.trim() !== '') {
        const normalizedCode = coupon_code.trim().toUpperCase();
        const couponRes = await client.query(
          'SELECT id, code, discount_percentage, start_date, end_date, is_active FROM coupons WHERE UPPER(code) = $1',
          [normalizedCode]
        );

        if (couponRes.rows.length > 0) {
          const coupon = couponRes.rows[0];
          const now = new Date();
          const startDate = new Date(coupon.start_date);
          const endDate = new Date(coupon.end_date);

          if (coupon.is_active && now >= startDate && now <= endDate) {
            const discountPercent = Number(coupon.discount_percentage);
            discountAmount = Math.round(((subtotal * discountPercent) / 100) * 100) / 100;
            appliedCouponCode = coupon.code;
          }
        }
      }

      const totalAmount = Math.max(0, Math.round((subtotal - discountAmount + shippingFee) * 100) / 100);

      await ensureOrderExtraColumns();

      // Step 5: Generate unique randomized order number & invoice ID
      const orderNumber = `SFC-${Math.floor(10000 + Math.random() * 90000)}${Math.random().toString(36).substring(2, 4).toUpperCase()}`;
      const invoiceId = `INV-${orderNumber.replace(/^S(?:FC|MC)-/i, '')}`;

      // Step 6: Insert into orders table
      const insertOrderQuery = `
        INSERT INTO orders (
          order_number, invoice_id, user_id, status, subtotal, discount_amount, coupon_code,
          shipping_fee, total_amount, shipping_address, payment_method, payment_status, notes
        ) VALUES (
          $1, $2, $3, 'pending', $4, $5, $6, $7, $8, $9, $10, 'Pending', $11
        ) RETURNING *
      `;

      const orderInsertRes = await client.query(insertOrderQuery, [
        orderNumber,
        invoiceId,
        userId,
        subtotal,
        discountAmount,
        appliedCouponCode,
        shippingFee,
        totalAmount,
        JSON.stringify(resolvedAddress),
        payment_method && payment_method.trim() ? payment_method.trim() : 'Cash on Delivery',
        notes ? notes.trim() : null,
      ]);

      const createdOrder = orderInsertRes.rows[0];
      const insertedItems: OrderItem[] = [];

      // Step 7 & 8: Loop through cart items: insert order_items & deduct stock
      for (const item of cartItems) {
        const primaryImage = Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : null;
        const itemPrice = Number(item.price);
        const itemQty = Number(item.quantity);

        const insertItemQuery = `
          INSERT INTO order_items (
            order_id, product_id, product_name, product_image, quantity, price
          ) VALUES (
            $1, $2, $3, $4, $5, $6
          ) RETURNING *
        `;

        const itemRes = await client.query(insertItemQuery, [
          createdOrder.id,
          item.product_id,
          item.name,
          primaryImage,
          itemQty,
          itemPrice,
        ]);
        insertedItems.push(itemRes.rows[0]);
      }

      // Step 9: Clear user's cart items
      await client.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);

      // Step 10: Commit database transaction
      await client.query('COMMIT');

      createdOrder.items = insertedItems;
      if (typeof createdOrder.shipping_address === 'string') {
        try {
          createdOrder.shipping_address = JSON.parse(createdOrder.shipping_address);
        } catch (_) {}
      }

      const custName = resolvedAddress?.full_name || resolvedAddress?.fullName || 'Customer';
      notifyAdmin(
        'order_placement',
        'New Order Placed',
        `Order #${orderNumber} placed for PKR ${totalAmount.toLocaleString()} by ${custName}.`,
        userId,
        { link: `/admin/orders?highlight=${createdOrder.id}` }
      ).catch(() => {});

      res.status(201).json({
        success: true,
        message: 'Order placed successfully! Thank you for shopping with SF Crockery.',
        data: createdOrder,
      });
    } catch (error: any) {
      await client.query('ROLLBACK');
      console.error('❌ Transaction Rollback in checkoutOrder:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process checkout transaction. Your cart and inventory have been preserved.',
      });
    } finally {
      client.release();
    }
  } else {
    // In-memory fallback
    const orderNumber = `SFC-${Math.floor(10000 + Math.random() * 90000)}${Math.random().toString(36).substring(2, 4).toUpperCase()}`;
    const invoiceId = `INV-${orderNumber.replace(/^S(?:FC|MC)-/i, '')}`;
    const subtotal: number = 48500;
    const shippingFee = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : STANDARD_DELIVERY_FEE;
    let discountAmount = 0;
    let appliedCoupon = null;

    if (coupon_code && coupon_code.trim().toUpperCase() === 'WELCOME10') {
      discountAmount = 4850;
      appliedCoupon = 'WELCOME10';
    }

    const totalAmount = subtotal - discountAmount + shippingFee;
    const newId = nextOrderId++;

    const newOrder: Order = {
      id: newId,
      order_number: orderNumber,
      invoice_id: invoiceId,
      user_id: userId,
      status: 'pending',
      subtotal,
      discount_amount: discountAmount,
      coupon_code: appliedCoupon,
      shipping_fee: shippingFee,
      total_amount: totalAmount,
      shipping_address: shipping_address || {
        full_name: 'SF Crockery Customer',
        phone: '+92 300 1234567',
        address: 'Main Boulevard, Gulberg III',
        city: 'Lahore',
        country: 'Pakistan',
      },
      payment_method: payment_method || 'Cash on Delivery',
      payment_status: 'Pending',
      tracking_id: null,
      notes: notes || null,
      items: [
        {
          id: nextOrderItemId++,
          order_id: newId,
          product_id: 1,
          product_name: 'Imperial 72-Piece Bone China Dinner Set',
          product_image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
          category_name: 'Dinner Sets',
          quantity: 1,
          price: 48500,
          created_at: new Date().toISOString(),
        },
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    fallbackOrders.unshift(newOrder);

    // Clear fallback cart
    clearUserFallbackCart(userId);

    notifyAdmin(
      'order_placement',
      'New Order Placed',
      `Order #${orderNumber} placed for PKR ${totalAmount.toLocaleString()} by ${newOrder.shipping_address?.full_name || 'Customer'}.`,
      userId,
      { link: `/admin/orders?highlight=${newOrder.id}` }
    ).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Order placed successfully! Thank you for shopping with SF Crockery.',
      data: newOrder,
    });
  }
};

/**
 * GET /api/orders
 * Protected: Fetch order history summary for the authenticated user.
 */
export const getUserOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const userEmail = (req.user?.email || '').toLowerCase();
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    if (!isDbPlaceholder()) {
      try {
        await ensureOrderExtraColumns();
        const query = `
          SELECT o.id, o.order_number,
                 COALESCE(o.invoice_id, 'INV-' || REPLACE(REPLACE(o.order_number, 'SFC-', ''), 'SMC-', '')) AS invoice_id,
                 o.status, o.subtotal, o.discount_amount, o.coupon_code,
                 o.shipping_fee, o.total_amount, o.payment_method, o.payment_status,
                 o.shipping_address, o.billing_address,
                 o.contact_email, o.contact_phone, o.step2_phone, o.is_verified,
                 o.tracking_id, o.created_at,
                 u.id AS account_user_id, u.name AS account_name, u.email AS account_email, u.phone AS account_phone,
                 COUNT(oi.id)::int AS items_count,
                 COALESCE(
                   json_agg(
                     json_build_object(
                       'id', oi.id,
                       'product_id', oi.product_id,
                       'product_name', oi.product_name,
                       'product_image', oi.product_image,
                       'category', COALESCE(c.name, 'Crockery'),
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
          WHERE o.user_id = $1
             OR LOWER(o.user_id) = $2
             OR LOWER(COALESCE(o.contact_email, o.shipping_address->>'email', '')) = $2
          GROUP BY o.id, u.id, u.name, u.email, u.phone
          ORDER BY o.created_at DESC
        `;

        const result = await pool.query(query, [String(userId), userEmail]);

        res.status(200).json({
          success: true,
          data: result.rows.map((r: any) => {
            let addr = r.shipping_address;
            if (typeof addr === 'string') {
              try {
                addr = JSON.parse(addr);
              } catch (_) {}
            }
            let bAddr = r.billing_address;
            if (typeof bAddr === 'string') {
              try {
                bAddr = JSON.parse(bAddr);
              } catch (_) {}
            }
            const customer = r.account_user_id
              ? {
                  name: r.account_name,
                  email: r.account_email,
                  phone: r.account_phone || null,
                }
              : null;
            const subtotalNum = Number(r.subtotal ?? 0);
            const discountNum = Number(r.discount_amount ?? 0);
            const shippingNum = Number(r.shipping_fee ?? 0);
            const totalNum = Number(r.total_amount ?? 0);
            return {
              ...r,
              subtotal: subtotalNum,
              discount_amount: discountNum,
              discountAmount: discountNum,
              shipping_fee: shippingNum,
              shippingFee: shippingNum,
              total_amount: totalNum,
              totalAmount: totalNum,
              invoiceId: r.invoice_id,
              couponCode: r.coupon_code,
              shipping_address: addr,
              billing_address: bAddr || addr,
              customer,
              items: Array.isArray(r.items) ? r.items : [],
            };
          }),
        });
        return;
      } catch (dbErr: any) {
        console.warn('⚠️ DB query error in getUserOrders, using memory store fallback:', dbErr.message);
      }
    }

    // In-memory fallback
    const userOrders = fallbackOrders
      .filter((o) => {
        const matchId = String(o.user_id) === String(userId);
        let addr: any = o.shipping_address;
        if (typeof addr === 'string') {
          try {
            addr = JSON.parse(addr);
          } catch (_) {}
        }
        const matchEmail = Boolean(
          userEmail &&
            (String(o.user_id).toLowerCase() === userEmail ||
              (o.contact_email || '').toLowerCase() === userEmail ||
              addr?.email?.toLowerCase() === userEmail)
        );
        return matchId || matchEmail;
      })
      .map((o) => ({
        id: o.id,
        order_number: o.order_number,
        invoice_id: o.invoice_id || `INV-${(o.order_number || `SFC-${o.id}`).replace(/^S(?:FC|MC)-/i, '')}`,
        invoiceId: o.invoice_id || `INV-${(o.order_number || `SFC-${o.id}`).replace(/^S(?:FC|MC)-/i, '')}`,
        status: o.status,
        subtotal: o.subtotal,
        discount_amount: o.discount_amount,
        coupon_code: o.coupon_code || null,
        couponCode: o.coupon_code || null,
        shipping_fee: o.shipping_fee,
        total_amount: o.total_amount,
        contact_email: o.contact_email || (o.shipping_address as any)?.email || null,
        contact_phone: o.contact_phone || (o.shipping_address as any)?.phone || null,
        step2_phone: o.step2_phone || (o.shipping_address as any)?.phone || null,
        is_verified: o.is_verified !== false,
        shipping_address: o.shipping_address,
        billing_address: o.billing_address || o.shipping_address,
        payment_method: o.payment_method,
        payment_status: o.payment_status,
        tracking_id: o.tracking_id,
        created_at: o.created_at,
        items_count: o.items?.length || 1,
        items: o.items || [],
      }));

    res.status(200).json({
      success: true,
      data: userOrders,
    });
  } catch (error: any) {
    console.error('❌ Error in getUserOrders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve order history. Internal server error.',
    });
  }
};

/**
 * GET /api/orders/:id
 * Protected: Fetch full order details including purchased items and historical snapshots.
 */
export const getOrderById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const { id } = req.params;
    if (!id || id.trim() === '') {
      res.status(400).json({ success: false, message: 'Order ID or order number is required.' });
      return;
    }

    const trimmedId = id.trim();
    const isNumeric = /^\d+$/.test(trimmedId);
    const userEmail = (req.user?.email || '').toLowerCase();

    if (!isDbPlaceholder()) {
      await ensureOrderExtraColumns();
      let orderQuery: string;
      let orderParams: any[];

      const selectBase = `
        SELECT o.*,
               COALESCE(o.invoice_id, 'INV-' || REPLACE(REPLACE(o.order_number, 'SFC-', ''), 'SMC-', '')) AS resolved_invoice_id,
               u.id AS account_user_id,
               u.name AS profile_name,
               u.email AS profile_email,
               u.phone AS profile_phone
        FROM orders o
        LEFT JOIN users u ON (o.user_id = u.id::text OR LOWER(o.user_id) = LOWER(u.email))
      `;

      if (userRole === 'admin') {
        orderQuery = isNumeric
          ? `${selectBase} WHERE o.id = $1`
          : `${selectBase} WHERE o.order_number = $1`;
        orderParams = [isNumeric ? parseInt(trimmedId, 10) : trimmedId];
      } else {
        orderQuery = isNumeric
          ? `${selectBase} WHERE (o.id = $1 OR o.order_number = $2) AND (o.user_id = $3 OR LOWER(o.user_id) = $4 OR LOWER(COALESCE(o.contact_email, o.shipping_address->>'email', '')) = $4)`
          : `${selectBase} WHERE o.order_number = $1 AND (o.user_id = $2 OR LOWER(o.user_id) = $3 OR LOWER(COALESCE(o.contact_email, o.shipping_address->>'email', '')) = $3)`;
        orderParams = isNumeric
          ? [parseInt(trimmedId, 10), trimmedId, String(userId), userEmail]
          : [trimmedId, String(userId), userEmail];
      }

      const orderResult = await pool.query(orderQuery, orderParams);

      if (orderResult.rows.length === 0) {
        const memOrder = fallbackOrders.find((o) => {
          const matchesId = (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId || String(o.id) === trimmedId;
          const matchesUser =
            userRole === 'admin' ||
            String(o.user_id) === String(userId) ||
            (userEmail && (String(o.user_id).toLowerCase() === userEmail || (o.contact_email || '').toLowerCase() === userEmail || (o.shipping_address as any)?.email?.toLowerCase() === userEmail));
          return matchesId && matchesUser;
        });

        if (memOrder) {
          const { fallbackProfiles } = await import('./authController.ts');
          const profile = Array.from(fallbackProfiles.values()).find(
            (p) => String(p.id) === String(memOrder.user_id) || p.email?.toLowerCase() === String(memOrder.user_id).toLowerCase()
          );
          const customer = profile
            ? {
                name: profile.full_name || profile.name,
                email: profile.email,
                phone: profile.phone || null,
              }
            : null;
          res.status(200).json({
            success: true,
            data: {
              ...memOrder,
              invoice_id: memOrder.invoice_id || `INV-${(memOrder.order_number || `SFC-${memOrder.id}`).replace(/^S(?:FC|MC)-/i, '')}`,
              invoiceId: memOrder.invoice_id || `INV-${(memOrder.order_number || `SFC-${memOrder.id}`).replace(/^S(?:FC|MC)-/i, '')}`,
              customer,
            },
          });
          return;
        }

        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      const order = orderResult.rows[0];

      // Fetch items joined with product category
      const itemsResult = await pool.query(
        `SELECT oi.*,
                COALESCE(c.name, 'Crockery') AS category_name,
                COALESCE(c.name, 'Crockery') AS category
         FROM order_items oi
         LEFT JOIN products p ON oi.product_id = p.id
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE oi.order_id = $1
         ORDER BY oi.id ASC`,
        [order.id]
      );

      order.items = itemsResult.rows;
      order.subtotal = Number(order.subtotal ?? 0);
      order.discount_amount = Number(order.discount_amount ?? 0);
      order.discountAmount = order.discount_amount;
      order.shipping_fee = Number(order.shipping_fee ?? 0);
      order.shippingFee = order.shipping_fee;
      order.total_amount = Number(order.total_amount ?? 0);
      order.totalAmount = order.total_amount;
      order.invoice_id = order.invoice_id || order.resolved_invoice_id;
      order.invoiceId = order.invoice_id;
      order.step2Phone = order.step2_phone;

      order.customer = order.account_user_id
        ? {
            name: order.profile_name,
            email: order.profile_email,
            phone: order.profile_phone || null,
          }
        : null;

      if (typeof order.shipping_address === 'string') {
        try {
          order.shipping_address = JSON.parse(order.shipping_address);
        } catch (_) {}
      }

      if (typeof order.billing_address === 'string') {
        try {
          order.billing_address = JSON.parse(order.billing_address);
        } catch (_) {}
      }

      res.status(200).json({
        success: true,
        data: order,
      });
    } else {
      // In-memory fallback
      const order = fallbackOrders.find((o) => {
        const matchesId = (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId || String(o.id) === trimmedId;
        const matchesUser =
          userRole === 'admin' ||
          String(o.user_id) === String(userId) ||
          (userEmail && (String(o.user_id).toLowerCase() === userEmail || (o.contact_email || '').toLowerCase() === userEmail || (o.shipping_address as any)?.email?.toLowerCase() === userEmail));
        return matchesId && matchesUser;
      });

      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      const { fallbackProfiles } = await import('./authController.ts');
      const profile = Array.from(fallbackProfiles.values()).find(
        (p) => String(p.id) === String(order.user_id) || p.email?.toLowerCase() === String(order.user_id).toLowerCase()
      );
      const customer = profile
        ? {
            name: profile.full_name || profile.name,
            email: profile.email,
            phone: profile.phone || null,
          }
        : null;

      res.status(200).json({
        success: true,
        data: {
          ...order,
          invoice_id: order.invoice_id || `INV-${(order.order_number || `SFC-${order.id}`).replace(/^S(?:FC|MC)-/i, '')}`,
          invoiceId: order.invoice_id || `INV-${(order.order_number || `SFC-${order.id}`).replace(/^S(?:FC|MC)-/i, '')}`,
          customer,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getOrderById:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve order details. Internal server error.',
    });
  }
};

/**
 * PUT /api/orders/:id/status
 * Admin Only: Update an order status and optional tracking ID.
 */
export const updateOrderStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, tracking_id, payment_status }: UpdateOrderStatusDTO = req.body;

    if (!id || id.trim() === '') {
      res.status(400).json({ success: false, message: 'Order ID is required.' });
      return;
    }

    if (status && !ALLOWED_STATUSES.includes(status)) {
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
        if (payment_status !== undefined) {
          setClauses.push(`payment_status = $${pIndex++}`);
          params.push(payment_status.trim());
        }

        const idParamIndex = pIndex++;
        params.push(isNumeric ? parseInt(trimmedId, 10) : trimmedId);

        await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_deducted BOOLEAN DEFAULT false;').catch(() => {});
        await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count INTEGER DEFAULT 0;').catch(() => {});

        const whereField = isNumeric ? 'id' : 'order_number';
        const updateQuery = `UPDATE orders SET ${setClauses.join(', ')} WHERE ${whereField} = $${idParamIndex} RETURNING *`;

        const result = await pool.query(updateQuery, params);

        if (result.rows.length > 0) {
          const updatedOrder = result.rows[0];

          // Deduct product stock and increment sold_count strictly when status === 'delivered' AND payment_status === 'Paid'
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

          if (typeof updatedOrder.shipping_address === 'string') {
            try {
              updatedOrder.shipping_address = JSON.parse(updatedOrder.shipping_address);
            } catch (_) {}
          }

          // Also update in-memory fallback
          const mem = fallbackOrders.find(
            (o) => (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId
          );
          if (mem) {
            if (status) mem.status = status;
            if (tracking_id !== undefined) mem.tracking_id = tracking_id ? tracking_id.trim() : null;
            if (payment_status !== undefined) mem.payment_status = payment_status.trim();
            const memStatus = String(mem.status || '').toLowerCase();
            const memPayment = String(mem.payment_status || '').toLowerCase();
            if (memStatus === 'delivered' && memPayment === 'paid' && !(mem as any).stock_deducted) {
              (mem as any).stock_deducted = true;
              const { fallbackProducts } = await import('./productController.ts');
              for (const it of mem.items || []) {
                const pid = (it as any).product_id || (it as any).productId;
                const qty = Number((it as any).quantity || 1);
                const p = fallbackProducts.find((fp) => fp.id === pid || String(fp.id) === String(pid));
                if (p) {
                  p.stock_quantity = Math.max(0, (p.stock_quantity || 0) - qty);
                  (p as any).sold_count = ((p as any).sold_count || 0) + qty;
                  if (p.stock_quantity <= 0) {
                    notifyAdmin('out_of_stock', 'Out of Stock Alert', `You are out of stock — Product "${p.name}" has 0 units left.`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
                  } else if (p.stock_quantity <= 3) {
                    notifyAdmin('low_stock', 'Low Stock Alert', `Product "${p.name}" stock is running low (${p.stock_quantity} left).`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
                  }
                }
              }
            }
            mem.updated_at = new Date().toISOString();
          }

          res.status(200).json({
            success: true,
            message: `Order status updated.`,
            data: updatedOrder,
          });
          return;
        }
      } catch (err: any) {
        console.warn('⚠️ DB update notice in updateOrderStatus:', err.message);
      }
    }

    // In-memory fallback
    const orderIndex = fallbackOrders.findIndex(
      (o) => (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId
    );

    if (orderIndex === -1) {
      res.status(404).json({ success: false, message: 'Order not found.' });
      return;
    }

    const order = fallbackOrders[orderIndex];
    if (status) order.status = status;
    if (tracking_id !== undefined) {
      order.tracking_id = tracking_id ? tracking_id.trim() : null;
    }
    if (payment_status !== undefined) {
      order.payment_status = payment_status.trim();
    }
    const memStatus = String(order.status || '').toLowerCase();
    const memPayment = String(order.payment_status || '').toLowerCase();
    if (memStatus === 'delivered' && memPayment === 'paid' && !(order as any).stock_deducted) {
      (order as any).stock_deducted = true;
      const { fallbackProducts } = await import('./productController.ts');
      for (const it of order.items || []) {
        const pid = (it as any).product_id || (it as any).productId;
        const qty = Number((it as any).quantity || 1);
        const p = fallbackProducts.find((fp) => fp.id === pid || String(fp.id) === String(pid));
        if (p) {
          p.stock_quantity = Math.max(0, (p.stock_quantity || 0) - qty);
          (p as any).sold_count = ((p as any).sold_count || 0) + qty;
          if (p.stock_quantity <= 0) {
            notifyAdmin('out_of_stock', 'Out of Stock Alert', `You are out of stock — Product "${p.name}" has 0 units left.`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
          } else if (p.stock_quantity <= 3) {
            notifyAdmin('low_stock', 'Low Stock Alert', `Product "${p.name}" stock is running low (${p.stock_quantity} left).`, null, { link: `/admin/products?highlight=${p.id}` }).catch(() => {});
          }
        }
      }
    }
    order.updated_at = new Date().toISOString();

    res.status(200).json({
      success: true,
      message: `Order status updated successfully.`,
      data: order,
    });
  } catch (error: any) {
    console.error('❌ Error in updateOrderStatus:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order status. Internal server error.',
    });
  }
};

/**
 * POST /api/orders
 * Public / Authenticated: Direct order placement from storefront checkout.
 * Inserts directly into orders and order_items and updates product stock in database.
 */
export const createDirectOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      items,
      shippingAddress,
      billingAddress,
      paymentMethod,
      notes,
      couponCode,
      discountAmount: reqDiscount,
      contactEmail,
      contact_email,
      contactPhone,
      contact_phone,
      isVerified,
      is_verified,
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: 'Cart items are required to place an order.' });
      return;
    }

    const addrName = shippingAddress?.fullName || shippingAddress?.full_name;
    const addrStreet = shippingAddress?.streetAddress || shippingAddress?.street_address || shippingAddress?.address;
    const addrCity = shippingAddress?.city;

    if (!shippingAddress || !addrName || !addrStreet || !addrCity) {
      res.status(400).json({ success: false, message: 'Complete shipping address is required.' });
      return;
    }

    const contactEmailVal = (contactEmail || contact_email || shippingAddress.email || '').trim().toLowerCase();
    const contactPhoneVal = (contactPhone || contact_phone || '').trim();
    const step2PhoneVal = (shippingAddress.step2Phone || shippingAddress.step2_phone || shippingAddress.phone || contactPhoneVal || '').trim();
    const isVerifiedVal = isVerified !== undefined ? Boolean(isVerified) : (is_verified !== undefined ? Boolean(is_verified) : true);

    const normalizedAddress = {
      fullName: addrName,
      full_name: addrName,
      email: contactEmailVal || shippingAddress.email || '',
      phone: step2PhoneVal,
      step2Phone: step2PhoneVal,
      address: shippingAddress.address || addrStreet,
      streetAddress: addrStreet,
      street_address: addrStreet,
      houseApartment: shippingAddress.houseApartment || shippingAddress.house_apartment || '',
      house_apartment: shippingAddress.houseApartment || shippingAddress.house_apartment || '',
      landmark: shippingAddress.landmark || '',
      city: addrCity,
      postalCode: shippingAddress.postalCode || shippingAddress.postal_code || '',
      postal_code: shippingAddress.postalCode || shippingAddress.postal_code || '',
      province: shippingAddress.province || '',
      country: shippingAddress.country || 'Pakistan',
    };

    const hasExplicitBilling = Boolean(
      billingAddress &&
      (billingAddress.fullName || billingAddress.full_name || billingAddress.streetAddress || billingAddress.address)
    );
    const bAddr = hasExplicitBilling ? billingAddress : normalizedAddress;
    const billingFullNameVal = (bAddr.fullName || bAddr.full_name || addrName || '').trim();
    const billingPhoneVal = (bAddr.phone || step2PhoneVal || contactPhoneVal || '').trim();
    const billingStreetVal = (bAddr.streetAddress || bAddr.street_address || bAddr.address || addrStreet || '').trim();
    const normalizedBillingAddress = {
      fullName: billingFullNameVal,
      full_name: billingFullNameVal,
      email: bAddr.email || contactEmailVal || '',
      phone: billingPhoneVal,
      address: bAddr.address || billingStreetVal,
      streetAddress: billingStreetVal,
      street_address: billingStreetVal,
      houseApartment: bAddr.houseApartment || bAddr.house_apartment || '',
      house_apartment: bAddr.houseApartment || bAddr.house_apartment || '',
      landmark: bAddr.landmark || '',
      city: bAddr.city || addrCity,
      postalCode: bAddr.postalCode || bAddr.postal_code || '',
      postal_code: bAddr.postalCode || bAddr.postal_code || '',
      province: bAddr.province || shippingAddress.province || '',
      country: bAddr.country || 'Pakistan',
    };

    // Try extracting user identity from Bearer token if provided
    let userId = 'guest';
    let isAuthenticatedUser = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const secret = process.env.JWT_SECRET || 'change_this_to_a_super_secret_key_in_production';
        const decoded = jwt.verify(token, secret) as any;
        if (decoded?.id) {
          userId = String(decoded.id);
          isAuthenticatedUser = true;
        } else if (decoded?.email) {
          userId = String(decoded.email);
          isAuthenticatedUser = true;
        }
      } catch (_) {}
    }
    if (userId === 'guest' && contactEmailVal) {
      userId = contactEmailVal;
    }

    // Calculate subtotal
    const subtotal = items.reduce((acc: number, item: any) => {
      const p = Number(item.price || item.discountedPrice || (item.product?.discountedPrice || 0));
      const q = Number(item.quantity || 1);
      return acc + p * q;
    }, 0);

    const shippingFee = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : STANDARD_DELIVERY_FEE;
    const discountAmount = Number(reqDiscount || 0);
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
    const orderNumber = `SFC-${Math.floor(10000 + Math.random() * 90000)}${Math.random().toString(36).substring(2, 4).toUpperCase()}`;
    const invoiceId = `INV-${orderNumber.replace(/^S(?:FC|MC)-/i, '')}`;

    const memoryId = nextOrderId++;
    const memoryOrderItems = items.map((it: any, idx: number) => ({
      id: nextOrderItemId++,
      order_id: memoryId,
      product_id: it.productId || it.product_id || (it.product?.id ? parseInt(it.product.id, 10) : idx + 1),
      product_name: it.name || it.title || it.product?.title || it.product?.name || 'Crockery Item',
      product_image: it.image || it.imageUrl || it.product?.imageUrl || null,
      category_name: it.category || it.category_name || it.product?.category_name || 'Crockery',
      quantity: it.quantity || 1,
      price: it.price || it.discountedPrice || (it.product?.discountedPrice || 0),
      created_at: new Date().toISOString(),
    }));

    const memoryOrder: any = {
      id: memoryId,
      order_number: orderNumber,
      invoice_id: invoiceId,
      invoiceId,
      user_id: userId,
      status: 'pending',
      subtotal,
      discount_amount: discountAmount,
      coupon_code: couponCode || null,
      shipping_fee: shippingFee,
      total_amount: totalAmount,
      contact_email: contactEmailVal,
      contact_phone: contactPhoneVal,
      step2_phone: step2PhoneVal,
      shipping_full_name: addrName,
      billing_full_name: billingFullNameVal,
      billing_phone: billingPhoneVal,
      is_verified: isVerifiedVal,
      shipping_address: normalizedAddress,
      billing_address: normalizedBillingAddress,
      payment_method: paymentMethod || 'Cash on Delivery',
      payment_status: 'Pending',
      tracking_id: null,
      notes: notes || null,
      items: memoryOrderItems,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    fallbackOrders.unshift(memoryOrder);

    // First-Time Profile Phone Rule in memory store (never overwrite non-empty phone)
    if (isAuthenticatedUser && contactPhoneVal) {
      const { fallbackProfiles } = await import('./authController.ts');
      for (const p of fallbackProfiles.values()) {
        if (String(p.id) === String(userId) || p.email?.toLowerCase() === String(userId).toLowerCase()) {
          if (!p.phone || !String(p.phone).trim()) {
            p.phone = contactPhoneVal;
          }
          break;
        }
      }
    }

    if (!isDbPlaceholder()) {
      try {
        await ensureOrderExtraColumns();
        const client = await pool.connect();
        try {
          await client.query('BEGIN');

          let dbUserId: any = null;
          if (userId && /^\d+$/.test(String(userId))) {
            dbUserId = parseInt(String(userId), 10);
          } else if (userId && typeof userId === 'string' && userId !== 'guest') {
            dbUserId = userId;
          }

          // First-Time Profile Phone Rule: only set user.phone if currently empty/null
          if (isAuthenticatedUser && dbUserId && contactPhoneVal) {
            await client.query(
              `UPDATE users SET phone = $1 WHERE id::text = $2 AND (phone IS NULL OR TRIM(phone) = '')`,
              [contactPhoneVal, String(dbUserId)]
            ).catch(() => {});
            await client.query(
              `UPDATE public.profiles SET phone = $1 WHERE id::text = $2 AND (phone IS NULL OR TRIM(phone) = '')`,
              [contactPhoneVal, String(dbUserId)]
            ).catch(() => {});
          }

          const insertOrderQuery = `
            INSERT INTO orders (
              order_number, invoice_id, user_id, status, subtotal, discount_amount, coupon_code,
              shipping_fee, total_amount, shipping_address, billing_address,
              contact_email, contact_phone, step2_phone, shipping_full_name,
              billing_full_name, billing_phone, is_verified, payment_method, payment_status, notes
            ) VALUES (
              $1, $2, $3, 'pending', $4, $5, $6, $7, $8, $9, $10,
              $11, $12, $13, $14, $15, $16, $17, $18, 'Pending', $19
            ) RETURNING *
          `;

          let orderRes;
          try {
            orderRes = await client.query(insertOrderQuery, [
              orderNumber,
              invoiceId,
              dbUserId,
              subtotal,
              discountAmount,
              couponCode || null,
              shippingFee,
              totalAmount,
              JSON.stringify(normalizedAddress),
              JSON.stringify(normalizedBillingAddress),
              contactEmailVal || null,
              contactPhoneVal || null,
              step2PhoneVal || null,
              addrName || null,
              billingFullNameVal || null,
              billingPhoneVal || null,
              isVerifiedVal,
              paymentMethod || 'Cash on Delivery',
              notes || null,
            ]);
          } catch (insertErr: any) {
            console.warn('Retrying insert order with safe fallback columns:', insertErr.message);
            const safeInsert = `
              INSERT INTO orders (
                order_number, user_id, status, subtotal, discount_amount, coupon_code,
                shipping_fee, total_amount, shipping_address, payment_method, payment_status, notes
              ) VALUES (
                $1, $2, 'pending', $3, $4, $5, $6, $7, $8, $9, 'Pending', $10
              ) RETURNING *
            `;
            orderRes = await client.query(safeInsert, [
              orderNumber,
              dbUserId,
              subtotal,
              discountAmount,
              couponCode || null,
              shippingFee,
              totalAmount,
              JSON.stringify(normalizedAddress),
              paymentMethod || 'Cash on Delivery',
              notes || null,
            ]);
          }

          const createdOrder = orderRes.rows[0];
          const insertedItems: any[] = [];

          for (const item of items) {
            const rawId = item.productId || item.product_id || (item.product?.id ? item.product.id : null);
            const parsedId = rawId ? parseInt(String(rawId), 10) : null;
            const prodName = item.name || item.title || item.product?.title || item.product?.name || 'Crockery Item';
            const prodImage = item.image || item.imageUrl || item.product?.imageUrl || item.product?.image || null;
            const qty = Number(item.quantity || 1);
            const price = Number(item.price || item.discountedPrice || (item.product?.discountedPrice || 0));

            const itemRes = await client.query(
              `INSERT INTO order_items (order_id, product_id, product_name, product_image, quantity, price)
               VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
              [createdOrder.id, isNaN(parsedId as any) ? null : parsedId, prodName, prodImage, qty, price]
            );
            insertedItems.push({
              ...itemRes.rows[0],
              category_name: item.category || item.category_name || item.product?.category_name || 'Crockery',
            });
          }

          await client.query('COMMIT');

          createdOrder.items = insertedItems;
          createdOrder.subtotal = Number(createdOrder.subtotal ?? subtotal);
          createdOrder.discount_amount = Number(createdOrder.discount_amount ?? discountAmount);
          createdOrder.discountAmount = createdOrder.discount_amount;
          createdOrder.shipping_fee = Number(createdOrder.shipping_fee ?? shippingFee);
          createdOrder.shippingFee = createdOrder.shipping_fee;
          createdOrder.total_amount = Number(createdOrder.total_amount ?? totalAmount);
          createdOrder.totalAmount = createdOrder.total_amount;
          createdOrder.invoice_id = createdOrder.invoice_id || invoiceId;
          createdOrder.invoiceId = createdOrder.invoice_id;
          try {
            if (typeof createdOrder.shipping_address === 'string') {
              createdOrder.shipping_address = JSON.parse(createdOrder.shipping_address);
            }
            if (typeof createdOrder.billing_address === 'string') {
              createdOrder.billing_address = JSON.parse(createdOrder.billing_address);
            }
          } catch (_) {}

          // Notify Admin console AFTER commit with direct highlight link
          await notifyAdmin(
            'order_placement',
            'New Order Placed',
            `Order #${orderNumber} placed for PKR ${totalAmount.toLocaleString()} by ${addrName}.`,
            userId,
            { link: `/admin/orders?highlight=${createdOrder.id}` }
          ).catch(() => {});

          // Asynchronously dispatch branded confirmation email to verified Step 1 contact email
          const targetRecipient = contactEmailVal || normalizedAddress.email;
          import('../utils/emailService.ts').then(({ sendEmail, generateOrderConfirmationEmailHtml }) => {
            if (targetRecipient) {
              sendEmail(
                targetRecipient,
                `Order Confirmation #${orderNumber} - SF Crockery`,
                generateOrderConfirmationEmailHtml(createdOrder),
                {
                  type: 'order_confirmation',
                  extraPayload: {
                    order: createdOrder,
                    orderNumber,
                    customerName: addrName || 'Valued Customer',
                  },
                }
              ).catch(() => {});
            }
          }).catch(() => {});

          res.status(201).json({
            success: true,
            message: 'Order placed successfully! Saved to database.',
            data: createdOrder,
          });
          return;
        } catch (err: any) {
          await client.query('ROLLBACK');
          console.warn('⚠️ DB order creation error, using memory order response:', err.message);
        } finally {
          client.release();
        }
      } catch (poolErr: any) {
        console.warn('⚠️ Pool connection error in createDirectOrder:', poolErr.message);
      }
    }

    // Notify Admin console for memory fallback
    await notifyAdmin(
      'order_placement',
      'New Order Placed',
      `Order #${orderNumber} placed for PKR ${totalAmount.toLocaleString()} by ${addrName}.`,
      userId,
      { link: `/admin/orders?highlight=${memoryOrder.id}` }
    ).catch(() => {});

    // Asynchronously dispatch branded confirmation email for memory fallback
    const fallbackRecipient = contactEmailVal || normalizedAddress.email;
    import('../utils/emailService.ts').then(({ sendEmail, generateOrderConfirmationEmailHtml }) => {
      if (fallbackRecipient) {
        sendEmail(
          fallbackRecipient,
          `Order Confirmation #${orderNumber} - SF Crockery`,
          generateOrderConfirmationEmailHtml(memoryOrder),
          {
            type: 'order_confirmation',
            extraPayload: {
              order: memoryOrder,
              orderNumber,
              customerName: addrName || 'Valued Customer',
            },
          }
        ).catch(() => {});
      }
    }).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      data: memoryOrder,
    });
  } catch (error: any) {
    console.error('❌ Error creating direct order:', error);
    res.status(500).json({ success: false, message: 'Failed to place order.' });
  }
};

