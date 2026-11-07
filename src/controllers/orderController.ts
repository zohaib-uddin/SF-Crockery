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
    order_number: 'SM-1793899200000',
    user_id: 'user-test-123',
    status: 'processing',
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

      const shippingFee = subtotal >= 5000 ? 0 : 250;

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

      // Step 5: Generate unique order number
      const orderNumber = `SM-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

      // Step 6: Insert into orders table
      const insertOrderQuery = `
        INSERT INTO orders (
          order_number, user_id, status, subtotal, discount_amount, coupon_code,
          shipping_fee, total_amount, shipping_address, payment_method, payment_status, notes
        ) VALUES (
          $1, $2, 'pending', $3, $4, $5, $6, $7, $8, $9, 'Pending', $10
        ) RETURNING *
      `;

      const orderInsertRes = await client.query(insertOrderQuery, [
        orderNumber,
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

        // Insert historical snapshot of product into order_items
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

        // Deduct inventory
        await client.query(
          'UPDATE products SET stock_quantity = stock_quantity - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [itemQty, item.product_id]
        );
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

      res.status(201).json({
        success: true,
        message: 'Order placed successfully! Thank you for shopping with SM Crockery.',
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
    const orderNumber = `SM-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const subtotal = 48500;
    const shippingFee = 0;
    let discountAmount = 0;
    let appliedCoupon = null;

    if (coupon_code && coupon_code.trim().toUpperCase() === 'WELCOME10') {
      discountAmount = 4850;
      appliedCoupon = 'WELCOME10';
    }

    const totalAmount = subtotal - discountAmount + shippingFee;

    const newOrder: Order = {
      id: nextOrderId++,
      order_number: orderNumber,
      user_id: userId,
      status: 'pending',
      subtotal,
      discount_amount: discountAmount,
      coupon_code: appliedCoupon,
      shipping_fee: shippingFee,
      total_amount: totalAmount,
      shipping_address: shipping_address || {
        full_name: 'SM Crockery Customer',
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
          order_id: nextOrderId,
          product_id: 1,
          product_name: 'Imperial 72-Piece Bone China Dinner Set',
          product_image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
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

    res.status(201).json({
      success: true,
      message: 'Order placed successfully! Thank you for shopping with SM Crockery.',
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
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const query = `
        SELECT o.id, o.order_number, o.status, o.subtotal, o.discount_amount,
               o.shipping_fee, o.total_amount, o.payment_method, o.payment_status,
               o.tracking_id, o.created_at,
               COUNT(oi.id)::int AS items_count
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE o.user_id = $1
        GROUP BY o.id
        ORDER BY o.created_at DESC
      `;

      const result = await pool.query(query, [userId]);

      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      const userOrders = fallbackOrders
        .filter((o) => o.user_id === userId)
        .map((o) => ({
          id: o.id,
          order_number: o.order_number,
          status: o.status,
          subtotal: o.subtotal,
          discount_amount: o.discount_amount,
          shipping_fee: o.shipping_fee,
          total_amount: o.total_amount,
          payment_method: o.payment_method,
          payment_status: o.payment_status,
          tracking_id: o.tracking_id,
          created_at: o.created_at,
          items_count: o.items?.length || 1,
        }));

      res.status(200).json({
        success: true,
        data: userOrders,
      });
    }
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

    if (!isDbPlaceholder()) {
      let orderQuery: string;
      let orderParams: any[];

      if (userRole === 'admin') {
        orderQuery = isNumeric
          ? 'SELECT * FROM orders WHERE id = $1'
          : 'SELECT * FROM orders WHERE order_number = $1';
        orderParams = [isNumeric ? parseInt(trimmedId, 10) : trimmedId];
      } else {
        orderQuery = isNumeric
          ? 'SELECT * FROM orders WHERE id = $1 AND user_id = $2'
          : 'SELECT * FROM orders WHERE order_number = $1 AND user_id = $2';
        orderParams = [isNumeric ? parseInt(trimmedId, 10) : trimmedId, userId];
      }

      const orderResult = await pool.query(orderQuery, orderParams);

      if (orderResult.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      const order = orderResult.rows[0];

      // Fetch items for this order
      const itemsResult = await pool.query(
        'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
        [order.id]
      );

      order.items = itemsResult.rows;

      if (typeof order.shipping_address === 'string') {
        try {
          order.shipping_address = JSON.parse(order.shipping_address);
        } catch (_) {}
      }

      res.status(200).json({
        success: true,
        data: order,
      });
    } else {
      // In-memory fallback
      const order = fallbackOrders.find((o) => {
        const matchesId = (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId;
        const matchesUser = userRole === 'admin' || o.user_id === userId;
        return matchesId && matchesUser;
      });

      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      res.status(200).json({
        success: true,
        data: order,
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
    const { status, tracking_id }: UpdateOrderStatusDTO = req.body;

    if (!id || id.trim() === '') {
      res.status(400).json({ success: false, message: 'Order ID is required.' });
      return;
    }

    if (!status || !ALLOWED_STATUSES.includes(status)) {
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
          ? `UPDATE orders SET status = $1, tracking_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *`
          : `UPDATE orders SET status = $1, tracking_id = $2, updated_at = CURRENT_TIMESTAMP WHERE order_number = $3 RETURNING *`;
        params = [status, tracking_id ? tracking_id.trim() : null, isNumeric ? parseInt(trimmedId, 10) : trimmedId];
      } else {
        updateQuery = isNumeric
          ? `UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`
          : `UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE order_number = $2 RETURNING *`;
        params = [status, isNumeric ? parseInt(trimmedId, 10) : trimmedId];
      }

      const result = await pool.query(updateQuery, params);

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      const updatedOrder = result.rows[0];

      if (typeof updatedOrder.shipping_address === 'string') {
        try {
          updatedOrder.shipping_address = JSON.parse(updatedOrder.shipping_address);
        } catch (_) {}
      }

      res.status(200).json({
        success: true,
        message: `Order status updated to '${status}'.`,
        data: updatedOrder,
      });
    } else {
      // In-memory fallback
      const orderIndex = fallbackOrders.findIndex(
        (o) => (isNumeric && o.id === parseInt(trimmedId, 10)) || o.order_number === trimmedId
      );

      if (orderIndex === -1) {
        res.status(404).json({ success: false, message: 'Order not found.' });
        return;
      }

      const order = fallbackOrders[orderIndex];
      order.status = status;
      if (tracking_id !== undefined) {
        order.tracking_id = tracking_id ? tracking_id.trim() : null;
      }
      order.updated_at = new Date().toISOString();

      res.status(200).json({
        success: true,
        message: `Order status updated to '${status}'.`,
        data: order,
      });
    }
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
    const { items, shippingAddress, paymentMethod, notes, couponCode } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: 'Cart items are required to place an order.' });
      return;
    }

    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.address || !shippingAddress.city) {
      res.status(400).json({ success: false, message: 'Complete shipping address is required.' });
      return;
    }

    // Try extracting user identity from Bearer token if provided
    let userId = 'guest';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const secret = process.env.JWT_SECRET || 'change_this_to_a_super_secret_key_in_production';
        const decoded = jwt.verify(token, secret) as any;
        if (decoded?.id) userId = String(decoded.id);
      } catch (_) {}
    }
    if (userId === 'guest' && shippingAddress.email) {
      userId = shippingAddress.email;
    }

    // Calculate subtotal
    const subtotal = items.reduce((acc: number, item: any) => {
      const p = Number(item.price || item.discountedPrice || (item.product?.discountedPrice || 0));
      const q = Number(item.quantity || 1);
      return acc + p * q;
    }, 0);

    const shippingFee = subtotal >= 5000 || subtotal === 0 ? 0 : 250;
    const totalAmount = subtotal + shippingFee;
    const orderNumber = `SMC-${Math.floor(10000 + Math.random() * 90000)}`;

    if (!isDbPlaceholder()) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const insertOrderQuery = `
          INSERT INTO orders (
            order_number, user_id, status, subtotal, discount_amount, coupon_code,
            shipping_fee, total_amount, shipping_address, payment_method, payment_status, notes
          ) VALUES (
            $1, $2, 'processing', $3, 0.00, $4, $5, $6, $7, $8, 'Pending', $9
          ) RETURNING *
        `;

        const orderRes = await client.query(insertOrderQuery, [
          orderNumber,
          userId,
          subtotal,
          couponCode || null,
          shippingFee,
          totalAmount,
          JSON.stringify(shippingAddress),
          paymentMethod || 'Cash on Delivery',
          notes || null,
        ]);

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
          insertedItems.push(itemRes.rows[0]);

          // Deduct stock if valid product_id
          if (parsedId && !isNaN(parsedId)) {
            await client.query(
              'UPDATE products SET stock_quantity = GREATEST(0, stock_quantity - $1), updated_at = CURRENT_TIMESTAMP WHERE id = $2',
              [qty, parsedId]
            ).catch(() => {});
          }
        }

        await client.query('COMMIT');

        createdOrder.items = insertedItems;
        try {
          if (typeof createdOrder.shipping_address === 'string') {
            createdOrder.shipping_address = JSON.parse(createdOrder.shipping_address);
          }
        } catch (_) {}

        res.status(201).json({
          success: true,
          message: 'Order placed successfully! Saved to database.',
          data: createdOrder,
        });
      } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      // In-memory fallback
      const newOrder: Order = {
        id: nextOrderId++,
        order_number: orderNumber,
        user_id: userId,
        status: 'processing',
        subtotal,
        discount_amount: 0,
        coupon_code: couponCode || null,
        shipping_fee: shippingFee,
        total_amount: totalAmount,
        shipping_address: shippingAddress,
        payment_method: paymentMethod || 'Cash on Delivery',
        payment_status: 'Pending',
        tracking_id: null,
        notes: notes || null,
        items: items.map((it: any, idx: number) => ({
          id: nextOrderItemId++,
          order_id: nextOrderId,
          product_id: it.productId || it.product_id || (it.product?.id ? parseInt(it.product.id, 10) : idx + 1),
          product_name: it.name || it.title || it.product?.title || it.product?.name || 'Crockery Item',
          product_image: it.image || it.imageUrl || it.product?.imageUrl || null,
          quantity: it.quantity || 1,
          price: it.price || it.discountedPrice || (it.product?.discountedPrice || 0),
          created_at: new Date().toISOString(),
        })),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      fallbackOrders.unshift(newOrder);

      res.status(201).json({
        success: true,
        message: 'Order placed successfully!',
        data: newOrder,
      });
    }
  } catch (error: any) {
    console.error('❌ Error creating direct order:', error);
    res.status(500).json({ success: false, message: 'Failed to place order.' });
  }
};

