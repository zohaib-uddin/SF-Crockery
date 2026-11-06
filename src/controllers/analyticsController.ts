import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import {
  AnalyticsOverview,
  DailySalesData,
  TopSellingProduct,
  RecentOrderOverview,
} from '../types/interactions.ts';

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * Recommended PostgreSQL Indexes for High-Performance Analytics Queries:
 * ---------------------------------------------------------------------
 * CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
 * CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
 * CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);
 * CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
 */

/**
 * GET /api/admin/analytics/overview
 * Admin Only: Fetch key dashboard KPIs in a single aggregated database query.
 */
export const getAnalyticsOverview = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    if (!isDbPlaceholder()) {
      const query = `
        SELECT
          (SELECT COALESCE(SUM(total_amount), 0)::float FROM orders WHERE status = 'delivered') AS total_revenue,
          (SELECT COUNT(*)::int FROM orders) AS total_orders,
          (SELECT COUNT(*)::int FROM public.profiles WHERE role = 'customer') AS total_customers,
          (SELECT COUNT(*)::int FROM orders WHERE status IN ('pending', 'processing')) AS pending_orders
      `;

      const result = await pool.query(query);
      const row = result.rows[0];

      const overview: AnalyticsOverview = {
        totalRevenue: Number(row.total_revenue) || 0,
        totalOrders: Number(row.total_orders) || 0,
        totalCustomers: Number(row.total_customers) || 0,
        pendingOrders: Number(row.pending_orders) || 0,
      };

      res.status(200).json({
        success: true,
        data: overview,
      });
    } else {
      // In-memory fallback
      const overview: AnalyticsOverview = {
        totalRevenue: 248500,
        totalOrders: 18,
        totalCustomers: 42,
        pendingOrders: 4,
      };

      res.status(200).json({
        success: true,
        data: overview,
      });
    }
  } catch (error: any) {
    console.error('❌ SQL Error in getAnalyticsOverview:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve analytics overview. Internal server error.',
    });
  }
};

/**
 * GET /api/admin/analytics/sales-chart
 * Admin Only: Fetch revenue trends for the last 30 days grouped by date.
 */
export const getSalesChart = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    if (!isDbPlaceholder()) {
      const query = `
        SELECT
          DATE(created_at)::text AS date,
          COALESCE(SUM(total_amount), 0)::float AS revenue
        FROM orders
        WHERE created_at >= NOW() - INTERVAL '30 days'
          AND status IN ('delivered', 'processing', 'pending')
        GROUP BY DATE(created_at)
        ORDER BY DATE(created_at) ASC
      `;

      const result = await pool.query(query);

      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      // In-memory fallback: 7-day realistic revenue distribution
      const sampleDays = 7;
      const sales: DailySalesData[] = [];
      const baseDate = new Date();

      for (let i = sampleDays - 1; i >= 0; i--) {
        const d = new Date(baseDate);
        d.setDate(d.getDate() - i);
        sales.push({
          date: d.toISOString().split('T')[0],
          revenue: Math.floor(15000 + (Math.sin(i) + 1) * 20000),
        });
      }

      res.status(200).json({
        success: true,
        data: sales,
      });
    }
  } catch (error: any) {
    console.error('❌ SQL Error in getSalesChart:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve sales chart data. Internal server error.',
    });
  }
};

/**
 * GET /api/admin/analytics/top-products
 * Admin Only: Fetch top 5 best-selling products by quantity sold.
 */
export const getTopSellingProducts = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    if (!isDbPlaceholder()) {
      const query = `
        SELECT
          oi.product_id,
          COALESCE(p.name, oi.product_name) AS name,
          COALESCE(p.images[1], oi.product_image) AS image,
          SUM(oi.quantity)::int AS total_sold,
          SUM(oi.price * oi.quantity)::float AS total_revenue
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        GROUP BY oi.product_id, p.name, p.images, oi.product_name, oi.product_image
        ORDER BY total_sold DESC
        LIMIT 5
      `;

      const result = await pool.query(query);

      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      // In-memory fallback
      const topProducts: TopSellingProduct[] = [
        {
          product_id: 1,
          name: 'Imperial 72-Piece Bone China Dinner Set',
          image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
          total_sold: 28,
          total_revenue: 1358000,
        },
        {
          product_id: 4,
          name: 'Granite Tri-Ply Die-Cast Cookware Set (10 Pcs)',
          image: 'https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80',
          total_sold: 22,
          total_revenue: 627000,
        },
        {
          product_id: 2,
          name: 'Nordic Matte Glaze 32-Piece Ceramic Set',
          image: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=800&q=80',
          total_sold: 19,
          total_revenue: 376200,
        },
        {
          product_id: 3,
          name: 'Borosilicate Glass Pitcher with 6 Ribbed Glasses',
          image: 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80',
          total_sold: 35,
          total_revenue: 173250,
        },
      ];

      res.status(200).json({
        success: true,
        data: topProducts,
      });
    }
  } catch (error: any) {
    console.error('❌ SQL Error in getTopSellingProducts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve top products. Internal server error.',
    });
  }
};

/**
 * GET /api/admin/analytics/recent-orders
 * Admin Only: Fetch the 10 most recent orders joined with customer profiles.
 */
export const getRecentOrders = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    if (!isDbPlaceholder()) {
      const query = `
        SELECT
          o.id,
          o.order_number,
          o.user_id,
          o.status,
          o.total_amount::float AS total_amount,
          o.payment_method,
          o.payment_status,
          o.created_at,
          COALESCE(pr.full_name, (o.shipping_address->>'full_name'), 'Customer') AS customer_name,
          COALESCE(pr.email, (o.shipping_address->>'email'), 'N/A') AS customer_email
        FROM orders o
        LEFT JOIN public.profiles pr ON o.user_id = pr.id::text OR o.user_id = pr.email
        ORDER BY o.created_at DESC
        LIMIT 10
      `;

      const result = await pool.query(query);

      res.status(200).json({
        success: true,
        data: result.rows,
      });
    } else {
      // In-memory fallback
      const recentOrders: RecentOrderOverview[] = [
        {
          id: 1,
          order_number: 'SM-1793906230051-3325',
          user_id: 'user-checkout-99',
          customer_name: 'Zohaib Uddin',
          customer_email: 'zohaib@smcrockery.pk',
          status: 'shipped',
          total_amount: 43650,
          payment_method: 'Cash on Delivery',
          payment_status: 'Pending',
          created_at: new Date().toISOString(),
        },
        {
          id: 2,
          order_number: 'SM-1793899200000',
          user_id: 'user-sample-12',
          customer_name: 'Amina Tariq',
          customer_email: 'amina.tariq@gmail.com',
          status: 'delivered',
          total_amount: 28500,
          payment_method: 'Cash on Delivery',
          payment_status: 'Paid',
          created_at: new Date(Date.now() - 86400000).toISOString(),
        },
      ];

      res.status(200).json({
        success: true,
        data: recentOrders,
      });
    }
  } catch (error: any) {
    console.error('❌ SQL Error in getRecentOrders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve recent orders. Internal server error.',
    });
  }
};
