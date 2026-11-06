import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { fallbackReviews, recalculateProductRatingsInDb } from './reviewController.ts';

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/admin/reviews
 * Admin Only: Fetch all product reviews with filters for is_approved and product_id, plus pagination.
 */
export const getAdminReviews = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
    const offset = (page - 1) * limit;

    const productId = req.query.product_id ? parseInt(req.query.product_id as string, 10) : undefined;
    const isApprovedParam = req.query.is_approved as string | undefined;

    if (!isDbPlaceholder()) {
      const conditions: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (productId && !isNaN(productId)) {
        conditions.push(`r.product_id = $${paramIndex}`);
        values.push(productId);
        paramIndex++;
      }

      if (isApprovedParam !== undefined && isApprovedParam !== '') {
        const isApprovedBool = isApprovedParam === 'true' || isApprovedParam === '1';
        conditions.push(`r.is_approved = $${paramIndex}`);
        values.push(isApprovedBool);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Count total reviews matching filter
      const countQuery = `
        SELECT COUNT(r.id)::int AS total
        FROM public.reviews r
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, values);
      const total = countResult.rows[0]?.total || 0;

      // Fetch reviews with joined product name and product image
      const reviewsQuery = `
        SELECT 
          r.id,
          r.product_id,
          r.user_id,
          r.user_name,
          r.rating,
          r.comment,
          r.images,
          r.is_approved,
          r.created_at,
          r.updated_at,
          p.name AS product_name,
          p.slug AS product_slug,
          p.images AS product_images
        FROM public.reviews r
        LEFT JOIN public.products p ON r.product_id = p.id
        ${whereClause}
        ORDER BY r.created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      const reviewsResult = await pool.query(reviewsQuery, [...values, limit, offset]);

      const formattedReviews = reviewsResult.rows.map((row) => ({
        id: row.id,
        productId: row.product_id,
        productName: row.product_name,
        productSlug: row.product_slug,
        productImage: Array.isArray(row.product_images) && row.product_images.length > 0 ? row.product_images[0] : null,
        userId: row.user_id,
        userName: row.user_name,
        rating: row.rating,
        comment: row.comment,
        images: row.images || [],
        isApproved: row.is_approved,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      res.status(200).json({
        success: true,
        data: formattedReviews,
        meta: {
          page,
          limit,
          total,
        },
      });
    } else {
      // In-memory fallback
      let filtered = [...fallbackReviews];

      if (productId && !isNaN(productId)) {
        filtered = filtered.filter((r) => r.product_id === productId);
      }

      if (isApprovedParam !== undefined && isApprovedParam !== '') {
        const isApprovedBool = isApprovedParam === 'true' || isApprovedParam === '1';
        filtered = filtered.filter((r) => r.is_approved === isApprovedBool);
      }

      filtered.sort(
        (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );

      const total = filtered.length;
      const paginated = filtered.slice(offset, offset + limit);

      const formattedReviews = paginated.map((r) => ({
        id: r.id,
        productId: r.product_id,
        productName: r.product_id === 1 ? 'Imperial 72-Piece Bone China Dinner Set' : 'Product #' + r.product_id,
        productSlug: r.product_id === 1 ? 'imperial-72-piece-bone-china-dinner-set' : 'product-' + r.product_id,
        productImage: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=400&q=80',
        userId: r.user_id,
        userName: r.user_name,
        rating: r.rating,
        comment: r.comment,
        images: r.images || [],
        isApproved: r.is_approved,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));

      res.status(200).json({
        success: true,
        data: formattedReviews,
        meta: {
          page,
          limit,
          total,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getAdminReviews:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve reviews. Internal server error.',
    });
  }
};

/**
 * PUT /api/admin/reviews/:id
 * Admin Only: Update review status (approve or reject) and trigger product rating recalculation.
 */
export const updateAdminReview = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const reviewId = parseInt(req.params.id, 10);
    if (isNaN(reviewId) || reviewId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Valid review ID is required.',
      });
      return;
    }

    const { is_approved, isApproved } = req.body;
    const approvalStatus = is_approved !== undefined ? Boolean(is_approved) : (isApproved !== undefined ? Boolean(isApproved) : true);

    if (!isDbPlaceholder()) {
      const updateResult = await pool.query(
        `UPDATE public.reviews
         SET is_approved = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [approvalStatus, reviewId]
      );

      if (updateResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Review not found.',
        });
        return;
      }

      const updatedReview = updateResult.rows[0];

      // Trigger product rating recalculation logic
      await recalculateProductRatingsInDb(updatedReview.product_id);

      res.status(200).json({
        success: true,
        message: `Review has been successfully ${approvalStatus ? 'approved' : 'rejected'}. Product ratings recalculated.`,
        data: updatedReview,
      });
    } else {
      // In-memory fallback
      const review = fallbackReviews.find((r) => r.id === reviewId);
      if (!review) {
        res.status(404).json({
          success: false,
          message: 'Review not found.',
        });
        return;
      }

      review.is_approved = approvalStatus;
      review.updated_at = new Date().toISOString();

      res.status(200).json({
        success: true,
        message: `Review has been successfully ${approvalStatus ? 'approved' : 'rejected'}. Product ratings recalculated.`,
        data: review,
      });
    }
  } catch (error: any) {
    console.error('❌ Error in updateAdminReview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update review status. Internal server error.',
    });
  }
};

/**
 * DELETE /api/admin/reviews/:id
 * Admin Only: Remove inappropriate or spam review and recalculate target product rating.
 */
export const deleteAdminReview = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const reviewId = parseInt(req.params.id, 10);
    if (isNaN(reviewId) || reviewId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Valid review ID is required.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      const deleteResult = await pool.query(
        'DELETE FROM public.reviews WHERE id = $1 RETURNING product_id, is_approved',
        [reviewId]
      );

      if (deleteResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Review not found.',
        });
        return;
      }

      const { product_id, is_approved } = deleteResult.rows[0];

      // Recalculate target product rating if the deleted review was approved
      if (is_approved) {
        await recalculateProductRatingsInDb(product_id);
      }

      res.status(200).json({
        success: true,
        message: 'Review deleted successfully. Product ratings recalculated.',
      });
    } else {
      // In-memory fallback
      const index = fallbackReviews.findIndex((r) => r.id === reviewId);
      if (index === -1) {
        res.status(404).json({
          success: false,
          message: 'Review not found.',
        });
        return;
      }

      fallbackReviews.splice(index, 1);

      res.status(200).json({
        success: true,
        message: 'Review deleted successfully. Product ratings recalculated.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in deleteAdminReview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete review. Internal server error.',
    });
  }
};
