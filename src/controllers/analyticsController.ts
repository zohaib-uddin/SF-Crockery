import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import {
  AnalyticsOverview,
  DailySalesData,
  TopSellingProduct,
  RecentOrderOverview,
} from '../types/interactions.ts';
import { fallbackOrders } from './orderController.ts';
import { fallbackProfiles } from './authController.ts';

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
          (
            SELECT COUNT(DISTINCT u.id)::int
            FROM users u
            WHERE COALESCE(LOWER(u.role), 'customer') != 'admin'
              AND EXISTS (
                SELECT 1
                FROM orders o
                WHERE o.user_id = u.id::text
                   OR LOWER(COALESCE(o.user_id, '')) = LOWER(u.email)
                   OR LOWER(COALESCE(o.contact_email, o.shipping_address->>'email', '')) = LOWER(u.email)
              )
          ) AS total_customers,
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
      // In-memory fallback computed strictly from non-admin customers who placed at least 1 order
      const rev = fallbackOrders.reduce((sum, o) => {
        const isCompleted = (o.status || '').toLowerCase() === 'delivered';
        return isCompleted ? sum + Number(o.total_amount || 0) : sum;
      }, 0);

      let activeCustomersCount = 0;
      for (const profile of fallbackProfiles.values()) {
        if ((profile.role || 'customer').toLowerCase() === 'admin') continue;
        const pId = String(profile.id || '');
        const pEmail = String(profile.email || '').toLowerCase();
        const hasOrder = fallbackOrders.some((o) => {
          const sEmail =
            typeof o.shipping_address === 'object' && o.shipping_address?.email
              ? String(o.shipping_address.email).toLowerCase()
              : '';
          const cEmail = (o as any).contact_email ? String((o as any).contact_email).toLowerCase() : '';
          return (
            String(o.user_id || '') === pId ||
            String(o.user_id || '').toLowerCase() === pEmail ||
            sEmail === pEmail ||
            cEmail === pEmail
          );
        });
        if (hasOrder) activeCustomersCount += 1;
      }

      const pending = fallbackOrders.filter(
        (o) => (o.status || '').toLowerCase() === 'pending' || (o.status || '').toLowerCase() === 'processing'
      ).length;

      const overview: AnalyticsOverview = {
        totalRevenue: rev,
        totalOrders: fallbackOrders.length,
        totalCustomers: activeCustomersCount,
        pendingOrders: pending,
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
      // In-memory fallback: dynamically aggregated from fallbackOrders
      const itemCounts: Record<number, { name: string; image: string; total_sold: number; total_revenue: number }> = {};
      fallbackOrders.forEach((ord) => {
        (ord.items || []).forEach((item) => {
          if (!item.product_id) return;
          const pid = Number(item.product_id);
          if (!itemCounts[pid]) {
            itemCounts[pid] = {
              name: item.product_name || `Product #${pid}`,
              image: item.product_image || '',
              total_sold: 0,
              total_revenue: 0,
            };
          }
          itemCounts[pid].total_sold += Number(item.quantity || 1);
          itemCounts[pid].total_revenue += Number(item.price || 0) * Number(item.quantity || 1);
        });
      });

      const topProducts: TopSellingProduct[] = Object.entries(itemCounts)
        .map(([id, data]) => ({
          product_id: Number(id),
          name: data.name,
          image: data.image,
          total_sold: data.total_sold,
          total_revenue: data.total_revenue,
        }))
        .sort((a, b) => b.total_sold - a.total_sold)
        .slice(0, 5);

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
      // In-memory fallback: dynamically map from fallbackOrders
      const profilesList = Array.from(fallbackProfiles.values()) as any[];
      const recentOrders: RecentOrderOverview[] = [...fallbackOrders]
        .sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime())
        .slice(0, 10)
        .map((o) => {
          const user = profilesList.find((p) => p.id === o.user_id || p.email === o.user_id);
          const customerName = user?.full_name || o.shipping_address?.full_name || 'Customer';
          const customerEmail = user?.email || (o.shipping_address as any)?.email || 'N/A';
          return {
            id: o.id,
            order_number: o.order_number,
            user_id: String(o.user_id),
            customer_name: customerName,
            customer_email: customerEmail,
            status: o.status,
            total_amount: Number(o.total_amount || 0),
            payment_method: o.payment_method || 'Cash on Delivery',
            payment_status: o.payment_status || 'Pending',
            created_at: o.created_at || new Date().toISOString(),
          };
        });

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
