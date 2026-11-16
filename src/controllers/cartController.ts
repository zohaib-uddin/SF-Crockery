import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { AddToCartDTO, UpdateCartDTO, CartItem, CartData } from '../types/store.ts';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../utils/formatters.ts';

// In-memory fallback cart store for offline development mode
export const fallbackCarts = new Map<string, CartItem[]>();

export const clearUserFallbackCart = (userId: string): void => {
  fallbackCarts.delete(userId);
};

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/cart
 * Protected: Fetch all cart items for authenticated user with product details and calculated totals.
 */
export const getCart = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const query = `
        SELECT ci.id, ci.user_id, ci.product_id, ci.quantity, ci.created_at, ci.updated_at,
               p.name, p.slug, p.price, p.compare_price, p.images, p.stock_quantity, p.is_active
        FROM cart_items ci
        LEFT JOIN products p ON ci.product_id = p.id
        WHERE ci.user_id = $1 AND p.is_active = true
        ORDER BY ci.created_at DESC
      `;

      const result = await pool.query(query, [userId]);

      const items: CartItem[] = result.rows.map((row) => {
        const itemPrice = Number(row.price) || 0;
        const qty = Number(row.quantity) || 1;
        return {
          id: row.id,
          user_id: row.user_id,
          product_id: row.product_id,
          quantity: qty,
          created_at: row.created_at,
          updated_at: row.updated_at,
          subtotal: itemPrice * qty,
          product: {
            id: row.product_id,
            name: row.name,
            slug: row.slug,
            price: itemPrice,
            compare_price: row.compare_price ? Number(row.compare_price) : null,
            images: Array.isArray(row.images) ? row.images : [],
            stock_quantity: Number(row.stock_quantity) || 0,
            is_active: Boolean(row.is_active),
          },
        };
      });

      const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
      const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
      // Free delivery on orders over PKR 5,000, otherwise flat PKR 500 fee
      const shippingFee = subtotal >= FREE_DELIVERY_THRESHOLD || items.length === 0 ? 0 : STANDARD_DELIVERY_FEE;
      const total = subtotal + shippingFee;

      const cartData: CartData = {
        items,
        totalItems,
        subtotal,
        shippingFee,
        total,
      };

      res.status(200).json({
        success: true,
        data: cartData,
      });
    } else {
      // In-memory fallback
      const userItems = fallbackCarts.get(userId) || [];
      const activeItems = userItems.filter((i) => i.product.is_active);

      const totalItems = activeItems.reduce((sum, i) => sum + i.quantity, 0);
      const subtotal = activeItems.reduce((sum, i) => sum + i.subtotal, 0);
      const shippingFee = subtotal >= FREE_DELIVERY_THRESHOLD || activeItems.length === 0 ? 0 : STANDARD_DELIVERY_FEE;
      const total = subtotal + shippingFee;

      res.status(200).json({
        success: true,
        data: {
          items: activeItems,
          totalItems,
          subtotal,
          shippingFee,
          total,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getCart:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve shopping cart. Internal server error.',
    });
  }
};

/**
 * POST /api/cart
 * Protected: Add product to user cart or update quantity if already present.
 */
export const addToCart = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const { product_id, quantity }: AddToCartDTO = req.body;

    if (!product_id || isNaN(Number(product_id))) {
      res.status(400).json({ success: false, message: 'Valid product_id is required.' });
      return;
    }

    const qty = Math.max(1, parseInt(quantity as any, 10) || 1);

    if (!isDbPlaceholder()) {
      // 1. Check product existence, active status, and stock
      const prodResult = await pool.query(
        'SELECT id, name, slug, price, compare_price, images, stock_quantity, is_active FROM products WHERE id = $1',
        [product_id]
      );

      if (prodResult.rows.length === 0 || !prodResult.rows[0].is_active) {
        res.status(404).json({ success: false, message: 'Product not found or is currently inactive.' });
        return;
      }

      const product = prodResult.rows[0];
      const stock = Number(product.stock_quantity) || 0;

      if (stock <= 0) {
        res.status(400).json({ success: false, message: 'Product is currently out of stock.' });
        return;
      }

      // 2. Check if item already exists in user's cart
      const existingCartResult = await pool.query(
        'SELECT id, quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
        [userId, product_id]
      );

      let cartItemRow: any;

      if (existingCartResult.rows.length > 0) {
        const existingItem = existingCartResult.rows[0];
        const newQuantity = existingItem.quantity + qty;

        if (newQuantity > stock) {
          res.status(400).json({
            success: false,
            message: `Cannot add more. Total quantity in cart (${newQuantity}) would exceed available stock (${stock}).`,
          });
          return;
        }

        const updateResult = await pool.query(
          'UPDATE cart_items SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
          [newQuantity, existingItem.id]
        );
        cartItemRow = updateResult.rows[0];
      } else {
        if (qty > stock) {
          res.status(400).json({
            success: false,
            message: `Requested quantity (${qty}) exceeds available stock (${stock}).`,
          });
          return;
        }

        const insertResult = await pool.query(
          `INSERT INTO cart_items (user_id, product_id, quantity)
           VALUES ($1, $2, $3)
           RETURNING *`,
          [userId, product_id, qty]
        );
        cartItemRow = insertResult.rows[0];
      }

      const itemPrice = Number(product.price) || 0;
      const finalQuantity = Number(cartItemRow.quantity);

      const cartItem: CartItem = {
        id: cartItemRow.id,
        user_id: cartItemRow.user_id,
        product_id: cartItemRow.product_id,
        quantity: finalQuantity,
        created_at: cartItemRow.created_at,
        updated_at: cartItemRow.updated_at,
        subtotal: itemPrice * finalQuantity,
        product: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: itemPrice,
          compare_price: product.compare_price ? Number(product.compare_price) : null,
          images: Array.isArray(product.images) ? product.images : [],
          stock_quantity: stock,
          is_active: product.is_active,
        },
      };

      res.status(200).json({
        success: true,
        message: 'Product added to cart successfully.',
        data: cartItem,
      });
    } else {
      // In-memory fallback
      let userItems = fallbackCarts.get(userId) || [];
      const existing = userItems.find((i) => i.product_id === Number(product_id));

      if (existing) {
        existing.quantity += qty;
        existing.subtotal = existing.quantity * existing.product.price;
        existing.updated_at = new Date().toISOString();
        res.status(200).json({
          success: true,
          message: 'Product quantity updated in cart.',
          data: existing,
        });
      } else {
        const newItem: CartItem = {
          id: Date.now(),
          user_id: userId,
          product_id: Number(product_id),
          quantity: qty,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          subtotal: 48500 * qty,
          product: {
            id: Number(product_id),
            name: 'Imperial 72-Piece Bone China Dinner Set',
            slug: 'imperial-72-piece-bone-china-dinner-set',
            price: 48500,
            compare_price: 58000,
            images: ['https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80'],
            stock_quantity: 14,
            is_active: true,
          },
        };
        userItems.push(newItem);
        fallbackCarts.set(userId, userItems);

        res.status(201).json({
          success: true,
          message: 'Product added to cart successfully.',
          data: newItem,
        });
      }
    }
  } catch (error: any) {
    console.error('❌ Error in addToCart:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart. Internal server error.',
    });
  }
};

/**
 * PUT /api/cart/:id
 * Protected: Update the quantity of a specific cart item.
 */
export const updateCartItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const cartItemId = parseInt(req.params.id, 10);
    const { quantity }: UpdateCartDTO = req.body;

    if (isNaN(cartItemId) || cartItemId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid cart item ID provided.' });
      return;
    }

    const qty = parseInt(quantity as any, 10);
    if (isNaN(qty) || qty <= 0) {
      res.status(400).json({ success: false, message: 'Quantity must be a positive integer greater than 0.' });
      return;
    }

    if (!isDbPlaceholder()) {
      // 1. Fetch cart item with product stock
      const query = `
        SELECT ci.id, ci.user_id, ci.product_id, ci.quantity,
               p.name, p.slug, p.price, p.compare_price, p.images, p.stock_quantity, p.is_active
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        WHERE ci.id = $1 AND ci.user_id = $2
      `;

      const result = await pool.query(query, [cartItemId, userId]);

      if (result.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Cart item not found.' });
        return;
      }

      const row = result.rows[0];
      const stock = Number(row.stock_quantity) || 0;

      if (qty > stock) {
        res.status(400).json({
          success: false,
          message: `Requested quantity (${qty}) exceeds available stock (${stock}).`,
        });
        return;
      }

      const updateResult = await pool.query(
        'UPDATE cart_items SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
        [qty, cartItemId]
      );

      const updatedRow = updateResult.rows[0];
      const itemPrice = Number(row.price) || 0;

      const updatedCartItem: CartItem = {
        id: updatedRow.id,
        user_id: updatedRow.user_id,
        product_id: updatedRow.product_id,
        quantity: qty,
        created_at: updatedRow.created_at,
        updated_at: updatedRow.updated_at,
        subtotal: itemPrice * qty,
        product: {
          id: row.product_id,
          name: row.name,
          slug: row.slug,
          price: itemPrice,
          compare_price: row.compare_price ? Number(row.compare_price) : null,
          images: Array.isArray(row.images) ? row.images : [],
          stock_quantity: stock,
          is_active: row.is_active,
        },
      };

      res.status(200).json({
        success: true,
        message: 'Cart item updated successfully.',
        data: updatedCartItem,
      });
    } else {
      // In-memory fallback
      const userItems = fallbackCarts.get(userId) || [];
      const item = userItems.find((i) => i.id === cartItemId);

      if (!item) {
        res.status(404).json({ success: false, message: 'Cart item not found.' });
        return;
      }

      item.quantity = qty;
      item.subtotal = item.product.price * qty;
      item.updated_at = new Date().toISOString();

      res.status(200).json({
        success: true,
        message: 'Cart item updated successfully.',
        data: item,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in updateCartItem:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cart item. Internal server error.',
    });
  }
};

/**
 * DELETE /api/cart/:id
 * Protected: Remove a specific item from user cart.
 */
export const removeCartItem = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const cartItemId = parseInt(req.params.id, 10);
    if (isNaN(cartItemId) || cartItemId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid cart item ID provided.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const deleteResult = await pool.query(
        'DELETE FROM cart_items WHERE id = $1 AND user_id = $2 RETURNING id',
        [cartItemId, userId]
      );

      if (deleteResult.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Cart item not found.' });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Item removed from cart successfully.',
      });
    } else {
      // In-memory fallback
      let userItems = fallbackCarts.get(userId) || [];
      const initialLength = userItems.length;
      userItems = userItems.filter((i) => i.id !== cartItemId);
      fallbackCarts.set(userId, userItems);

      if (userItems.length === initialLength) {
        res.status(404).json({ success: false, message: 'Cart item not found.' });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Item removed from cart successfully.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in removeCartItem:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove cart item. Internal server error.',
    });
  }
};

/**
 * DELETE /api/cart
 * Protected: Clear all items from authenticated user's cart.
 */
export const clearCart = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    if (!isDbPlaceholder()) {
      await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);

      res.status(200).json({
        success: true,
        message: 'Cart cleared successfully.',
      });
    } else {
      // In-memory fallback
      fallbackCarts.delete(userId);

      res.status(200).json({
        success: true,
        message: 'Cart cleared successfully.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in clearCart:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart. Internal server error.',
    });
  }
};
