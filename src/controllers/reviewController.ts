import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { Review, CreateReviewDTO } from '../types/interactions.ts';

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
 * POST /api/reviews
 * Protected: Create a review for a product (defaults to is_approved = false).
 */
export const createReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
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

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully and is pending approval.',
        data: insertResult.rows[0],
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
