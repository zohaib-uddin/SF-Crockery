import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { Review, CreateReviewDTO } from '../types/interactions.ts';
import { fallbackOrders } from './orderController.ts';
import { notifyAdmin } from './notificationController.ts';

// In-memory fallback reviews for offline development mode
export let fallbackReviews: Review[] = [
  {
    id: 1,
    product_id: 1,
    user_id: 'user-sample-1',
    user_name: 'Ayesha Malik',
    rating: 5,
    comment: 'The 24K gold filigree borders are truly stunning in person. Superb bone china quality!',
    images: ['https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80'],
    is_approved: true,
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 2,
    product_id: 1,
    user_id: 'user-sample-2',
    user_name: 'Bilal Khan',
    rating: 5,
    comment: 'Flawless packaging and safe delivery to Lahore. Worth every rupee for royal dinner hosting.',
    images: [],
    is_approved: true,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

let nextReviewId = 3;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * Helper to recalculate average rating and reviews count for a product in SQL
 */
export const recalculateProductRatingsInDb = async (productId: number): Promise<void> => {
  const updateQuery = `
    UPDATE products
    SET rating = COALESCE((
          SELECT ROUND(AVG(rating)::numeric, 1)
          FROM public.reviews
          WHERE product_id = $1 AND is_approved = true
        ), 0.0),
        reviews_count = (
          SELECT COUNT(*)::int
          FROM public.reviews
          WHERE product_id = $1 AND is_approved = true
        ),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
  `;
  await pool.query(updateQuery, [productId]);
};

/**
 * Helper to check if a user has purchased a product and the order was delivered AND paid
 */
export const verifyPurchaseEligibility = async (
  userId: string,
  userEmail: string | undefined,
  productId: number
): Promise<{ eligible: boolean; message: string; reason?: string }> => {
  // 1. Check in-memory fallbackOrders
  const memoryMatch = fallbackOrders.find((ord) => {
    const isUserOrder =
      String(ord.user_id) === String(userId) ||
      (userEmail && String(ord.user_id).toLowerCase() === userEmail.toLowerCase()) ||
      (userEmail && typeof ord.shipping_address === 'object' && (ord.shipping_address as any)?.email?.toLowerCase() === userEmail.toLowerCase());

    if (!isUserOrder) return false;

    const isDelivered = (ord.status || '').toLowerCase() === 'delivered';
    const isPaid = (ord.payment_status || '').toLowerCase() === 'paid';

    if (!isDelivered || !isPaid) return false;

    const hasItem = Array.isArray(ord.items) && ord.items.some(
      (it: any) => Number(it.product_id) === Number(productId) || String(it.product_id) === String(productId)
    );

    return hasItem;
  });

  if (memoryMatch) {
    return { eligible: true, message: 'Verified purchase confirmed. You are eligible to review this product.' };
  }

  // 2. Check Database if active
  if (!isDbPlaceholder()) {
    try {
      const dbQuery = `
        SELECT o.id, o.status, o.payment_status
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        WHERE (o.user_id::text = $1 OR o.user_id::text = $2 OR o.shipping_address->>'email' ILIKE $2)
          AND LOWER(o.status) = 'delivered'
          AND LOWER(o.payment_status) = 'paid'
          AND oi.product_id = $3
        LIMIT 1
      `;
      const res = await pool.query(dbQuery, [userId, userEmail || '', productId]);
      if (res.rows.length > 0) {
        return { eligible: true, message: 'Verified purchase confirmed. You are eligible to review this product.' };
      }
    } catch (err: any) {
      console.warn('⚠️ DB purchase eligibility check error:', err.message);
    }
  }

  return {
    eligible: false,
    reason: 'not_purchased_or_delivered',
    message: 'Only verified customers who purchased and received this product with confirmed payment (Delivered & Paid) can submit a review.',
  };
};

/**
 * GET /api/reviews/product/:productId/eligibility
 * Checks whether the authenticated user has purchased, received and paid for this product.
 */
export const checkProductReviewEligibility = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const userEmail = req.user?.email;

    if (!userId) {
      res.status(200).json({
        success: true,
        eligible: false,
        reason: 'unauthenticated',
        message: 'Please sign in to your customer account to write a review.',
      });
      return;
    }

    const productId = parseInt(req.params.productId, 10);
    if (isNaN(productId) || productId <= 0) {
      res.status(400).json({ success: false, message: 'Valid productId is required.' });
      return;
    }

    const result = await verifyPurchaseEligibility(userId, userEmail, productId);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    console.error('❌ Error in checkProductReviewEligibility:', error);
    res.status(500).json({ success: false, message: 'Failed to check review eligibility.' });
  }
};

/**
 * POST /api/reviews
 * Protected: Create a review for a product (defaults to is_approved = false).
 * Enforces strict validation: user must have a delivered and paid order containing the product.
 */
export const createReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const userEmail = req.user?.email;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
      return;
    }

    const { product_id, rating, comment, images }: CreateReviewDTO = req.body;

    const numericProductId = parseInt(product_id as any, 10);
    const numericRating = parseInt(rating as any, 10);

    if (isNaN(numericProductId) || numericProductId <= 0) {
      res.status(400).json({ success: false, message: 'Valid product_id is required.' });
      return;
    }

    if (isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      res.status(400).json({ success: false, message: 'Rating must be an integer between 1 and 5.' });
      return;
    }

    if (!comment || typeof comment !== 'string' || comment.trim() === '') {
      res.status(400).json({ success: false, message: 'Review comment cannot be empty.' });
      return;
    }

    // Strict Purchase Validation Check
    const eligibility = await verifyPurchaseEligibility(userId, userEmail, numericProductId);
    if (!eligibility.eligible) {
      res.status(403).json({
        success: false,
        message: eligibility.message,
        reason: eligibility.reason,
      });
      return;
    }

    const validImages = Array.isArray(images)
      ? images.filter((img) => typeof img === 'string' && img.trim() !== '')
      : [];

    if (!isDbPlaceholder()) {
      // 1. Verify product exists
      const productCheck = await pool.query('SELECT id FROM products WHERE id = $1', [numericProductId]);
      if (productCheck.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Product not found.' });
        return;
      }

      // 2. Prevent duplicate reviews by the same user for this product
      const duplicateCheck = await pool.query(
        'SELECT id FROM public.reviews WHERE product_id = $1 AND user_id = $2',
        [numericProductId, userId]
      );

      if (duplicateCheck.rows.length > 0) {
        res.status(400).json({
          success: false,
          message: 'You have already reviewed this product.',
        });
        return;
      }

      // 3. Resolve user display name from profiles or JWT
      const profileRes = await pool.query(
        'SELECT full_name FROM public.profiles WHERE id::text = $1',
        [userId]
      );
      const userName = profileRes.rows[0]?.full_name || req.user?.email || 'Verified Customer';

      // 4. Insert review with is_approved = false
      const insertQuery = `
        INSERT INTO public.reviews (
          product_id, user_id, user_name, rating, comment, images, is_approved
        ) VALUES (
          $1, $2, $3, $4, $5, $6, false
        ) RETURNING *
      `;

      const insertResult = await pool.query(insertQuery, [
        numericProductId,
        userId,
        userName,
        numericRating,
        comment.trim(),
        validImages,
      ]);

      const createdReview = insertResult.rows[0];

      notifyAdmin(
        'review_created',
        'New Product Review',
        `${userName} submitted a ${numericRating}-star review for product #${numericProductId}.`,
        userId,
        { link: `/admin/reviews?highlight=${createdReview.id}` }
      ).catch(() => {});

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully and is pending approval.',
        data: createdReview,
      });
    } else {
      // In-memory fallback
      const exists = fallbackReviews.some(
        (r) => r.product_id === numericProductId && r.user_id === userId
      );

      if (exists) {
        res.status(400).json({
          success: false,
          message: 'You have already reviewed this product.',
        });
        return;
      }

      const newReview: Review = {
        id: nextReviewId++,
        product_id: numericProductId,
        user_id: userId,
        user_name: req.user?.email || 'Verified Customer',
        rating: numericRating,
        comment: comment.trim(),
        images: validImages,
        is_approved: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      fallbackReviews.unshift(newReview);

      notifyAdmin(
        'review_created',
        'New Product Review',
        `${newReview.user_name} submitted a ${numericRating}-star review for product #${numericProductId}.`,
        userId,
        { link: `/admin/reviews?highlight=${newReview.id}` }
      ).catch(() => {});

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully and is pending approval.',
        data: newReview,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in createReview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit review. Internal server error.',
    });
  }
};

/**
 * GET /api/reviews/product/:productId
 * Public: Fetch all approved reviews for a specific product.
 */
export const getProductReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    const numericProductId = parseInt(productId, 10);

    if (isNaN(numericProductId) || numericProductId <= 0) {
      res.status(400).json({ success: false, message: 'Valid productId is required.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const query = `
        SELECT id, product_id, user_id, user_name, rating, comment, images, is_approved, created_at
        FROM public.reviews
        WHERE product_id = $1 AND is_approved = true
        ORDER BY created_at DESC
      `;

      const result = await pool.query(query, [numericProductId]);
      const reviews = result.rows;

      const totalReviews = reviews.length;
      const averageRating =
        totalReviews > 0
          ? Math.round((reviews.reduce((sum, r) => sum + Number(r.rating), 0) / totalReviews) * 10) / 10
          : 0;

      res.status(200).json({
        success: true,
        data: {
          reviews,
          averageRating,
          totalReviews,
        },
      });
    } else {
      // In-memory fallback
      const reviews = fallbackReviews.filter(
        (r) => r.product_id === numericProductId && r.is_approved
      );

      const totalReviews = reviews.length;
      const averageRating =
        totalReviews > 0
          ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10
          : 0;

      res.status(200).json({
        success: true,
        data: {
          reviews,
          averageRating,
          totalReviews,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getProductReviews:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve product reviews. Internal server error.',
    });
  }
};

/**
 * PUT /api/reviews/:id/approve
 * Admin Only: Approve a pending review and dynamically recalculate product rating and count.
 */
export const approveReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const reviewId = parseInt(req.params.id, 10);
    if (isNaN(reviewId) || reviewId <= 0) {
      res.status(400).json({ success: false, message: 'Valid review ID is required.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const updateResult = await pool.query(
        'UPDATE public.reviews SET is_approved = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
        [reviewId]
      );

      if (updateResult.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Review not found.' });
        return;
      }

      const approvedReview = updateResult.rows[0];

      // Crucial: Dynamically recalculate target product's rating and reviews_count via SQL aggregate functions
      await recalculateProductRatingsInDb(approvedReview.product_id);

      res.status(200).json({
        success: true,
        message: 'Review approved successfully. Product ratings updated.',
        data: approvedReview,
      });
    } else {
      // In-memory fallback
      const review = fallbackReviews.find((r) => r.id === reviewId);
      if (!review) {
        res.status(404).json({ success: false, message: 'Review not found.' });
        return;
      }

      review.is_approved = true;
      review.updated_at = new Date().toISOString();

      res.status(200).json({
        success: true,
        message: 'Review approved successfully. Product ratings updated.',
        data: review,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in approveReview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve review. Internal server error.',
    });
  }
};

/**
 * DELETE /api/reviews/:id
 * Admin Only: Delete a review and recalculate target product's rating and count.
 */
export const deleteReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const reviewId = parseInt(req.params.id, 10);
    if (isNaN(reviewId) || reviewId <= 0) {
      res.status(400).json({ success: false, message: 'Valid review ID is required.' });
      return;
    }

    if (!isDbPlaceholder()) {
      const deleteResult = await pool.query(
        'DELETE FROM public.reviews WHERE id = $1 RETURNING product_id',
        [reviewId]
      );

      if (deleteResult.rows.length === 0) {
        res.status(404).json({ success: false, message: 'Review not found.' });
        return;
      }

      const productId = deleteResult.rows[0].product_id;

      // Recalculate target product's rating and reviews_count after deletion
      await recalculateProductRatingsInDb(productId);

      res.status(200).json({
        success: true,
        message: 'Review deleted successfully. Product ratings recalculated.',
      });
    } else {
      // In-memory fallback
      const index = fallbackReviews.findIndex((r) => r.id === reviewId);
      if (index === -1) {
        res.status(404).json({ success: false, message: 'Review not found.' });
        return;
      }

      fallbackReviews.splice(index, 1);

      res.status(200).json({
        success: true,
        message: 'Review deleted successfully. Product ratings recalculated.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in deleteReview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete review. Internal server error.',
    });
  }
};
