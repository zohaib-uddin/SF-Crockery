import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { AddToWishlistDTO, WishlistItem } from '../types/store.ts';

// In-memory fallback for development/offline mode
const fallbackWishlists = new Map<string, WishlistItem[]>();

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/wishlist
 * Protected: Fetch all wishlist items for authenticated user.
 */
export const getWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const query = `
        SELECT w.id, w.user_id, w.product_id, w.created_at,
               p.name, p.slug, p.price, p.compare_price, p.images, p.stock_quantity, p.is_active
        FROM wishlist w
        LEFT JOIN products p ON w.product_id = p.id
        WHERE w.user_id = $1 AND p.is_active = true
        ORDER BY w.created_at DESC
      `;

      const result = await pool.query(query, [userId]);

      const items: WishlistItem[] = result.rows.map((row) => ({
        id: row.id,
        user_id: row.user_id,
        product_id: row.product_id,
        created_at: row.created_at,
        product: {
          id: row.product_id,
          name: row.name,
          slug: row.slug,
          price: Number(row.price) || 0,
          compare_price: row.compare_price ? Number(row.compare_price) : null,
          images: Array.isArray(row.images) ? row.images : [],
          stock_quantity: Number(row.stock_quantity) || 0,
          is_active: Boolean(row.is_active),
        },
      }));

      res.status(200).json({
        success: true,
        data: items,
      });
    } else {
      // In-memory fallback
      const userItems = fallbackWishlists.get(userId) || [];
      const activeItems = userItems.filter((i) => i.product.is_active !== false);

      res.status(200).json({
        success: true,
        data: activeItems,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve wishlist. Internal server error.',
    });
  }
};

/**
 * POST /api/wishlist
 * Protected: Add product to user's wishlist (prevents duplicates).
 */
export const addToWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const { product_id }: AddToWishlistDTO = req.body;
    const numericProductId = parseInt(product_id as any, 10);

    if (isNaN(numericProductId) || numericProductId <= 0) {
      res.status(400).json({ success: false, message: 'Valid product_id is required.' });
      return;
    }

    if (!isDbPlaceholder()) {
      // 1. Check product existence
      const prodResult = await pool.query(
        'SELECT id, name, slug, price, compare_price, images, stock_quantity, is_active FROM products WHERE id = $1',
        [numericProductId]
      );

      if (prodResult.rows.length === 0 || !prodResult.rows[0].is_active) {
        res.status(404).json({ success: false, message: 'Product not found or is currently inactive.' });
        return;
      }

      const product = prodResult.rows[0];

      // 2. Check for duplicate in wishlist
      const duplicateCheck = await pool.query(
        'SELECT id FROM wishlist WHERE user_id = $1 AND product_id = $2',
        [userId, numericProductId]
      );

      if (duplicateCheck.rows.length > 0) {
        res.status(400).json({
          success: false,
          message: 'Product is already in your wishlist.',
        });
        return;
      }

      // 3. Insert into wishlist
      const insertResult = await pool.query(
        'INSERT INTO wishlist (user_id, product_id) VALUES ($1, $2) RETURNING *',
        [userId, numericProductId]
      );

      const insertedRow = insertResult.rows[0];
      const wishlistItem: WishlistItem = {
        id: insertedRow.id,
        user_id: insertedRow.user_id,
        product_id: insertedRow.product_id,
        created_at: insertedRow.created_at,
        product: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: Number(product.price) || 0,
          compare_price: product.compare_price ? Number(product.compare_price) : null,
          images: Array.isArray(product.images) ? product.images : [],
          stock_quantity: Number(product.stock_quantity) || 0,
          is_active: product.is_active,
        },
      };

      res.status(201).json({
        success: true,
        message: 'Product added to wishlist successfully.',
        data: wishlistItem,
      });
    } else {
      // In-memory fallback
      let userItems = fallbackWishlists.get(userId) || [];
      const exists = userItems.some((i) => i.product_id === numericProductId);

      if (exists) {
        res.status(400).json({
          success: false,
          message: 'Product is already in your wishlist.',
        });
        return;
      }

      const newItem: WishlistItem = {
        id: Date.now(),
        user_id: userId,
        product_id: numericProductId,
        created_at: new Date().toISOString(),
        product: {
          id: numericProductId,
          name: 'Imperial 72-Piece Bone China Dinner Set',
          slug: 'imperial-72-piece-bone-china-dinner-set',
          price: 48500,
          images: ['https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80'],
          stock_quantity: 14,
          is_active: true,
        },
      };

      userItems.push(newItem);
      fallbackWishlists.set(userId, userItems);

      res.status(201).json({
        success: true,
        message: 'Product added to wishlist successfully.',
        data: newItem,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in addToWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to wishlist. Internal server error.',
    });
  }
};

/**
 * DELETE /api/wishlist/:productId
 * Protected: Remove product from user's wishlist using productId.
 */
export const removeFromWishlist = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const productId = parseInt(req.params.productId, 10);
    if (isNaN(productId) || productId <= 0) {
      res.status(400).json({ success: false, message: 'Invalid product ID provided.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const deleteResult = await pool.query(
        'DELETE FROM wishlist WHERE user_id = $1 AND product_id = $2 RETURNING id',
        [userId, productId]
      );

      if (deleteResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Item not found in wishlist.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Product removed from wishlist successfully.',
      });
    } else {
      // In-memory fallback
      let userItems = fallbackWishlists.get(userId) || [];
      const initialLength = userItems.length;
      userItems = userItems.filter((i) => i.product_id !== productId);
      fallbackWishlists.set(userId, userItems);

      if (userItems.length === initialLength) {
        res.status(404).json({
          success: false,
          message: 'Item not found in wishlist.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Product removed from wishlist successfully.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in removeFromWishlist:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove product from wishlist. Internal server error.',
    });
  }
};
