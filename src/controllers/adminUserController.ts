import { Response } from 'express';
import { pool } from '../config/db.ts';
import { AuthenticatedRequest } from '../types/auth.ts';
import { fallbackProfiles } from './authController.ts';
import { fallbackOrders } from './orderController.ts';
import { fallbackAddresses } from './addressController.ts';

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/admin/users
 * Admin Only: Fetch paginated list of users with search and total order counts.
 */
export const getAdminUsers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
    const offset = (page - 1) * limit;
    const search = ((req.query.search || req.query.q || '') as string).trim();
    const role = (req.query.role as string)?.trim().toLowerCase();

    if (!isDbPlaceholder()) {
      const conditions: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      if (search) {
        conditions.push(`(p.full_name ILIKE $${paramIndex} OR p.email ILIKE $${paramIndex})`);
        values.push(`%${search}%`);
        paramIndex++;
      }

      if (role && (role === 'admin' || role === 'customer')) {
        conditions.push(`p.role = $${paramIndex}`);
        values.push(role);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Count total matching users
      const countQuery = `
        SELECT COUNT(*)::int AS total
        FROM public.profiles p
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, values);
      const total = countResult.rows[0]?.total || 0;

      // Fetch users with order count via LEFT JOIN
      const usersQuery = `
        SELECT 
          p.id,
          p.full_name,
          p.email,
          p.phone,
          p.role,
          p.avatar_url,
          p.created_at,
          p.updated_at,
          COUNT(o.id)::int AS orders_count,
          COALESCE(SUM(o.total_amount), 0)::numeric AS total_spent
        FROM public.profiles p
        LEFT JOIN public.orders o ON (o.user_id = p.id::text OR o.user_id = p.clerk_id)
        ${whereClause}
        GROUP BY p.id, p.full_name, p.email, p.phone, p.role, p.avatar_url, p.created_at, p.updated_at
        ORDER BY p.created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      const usersResult = await pool.query(usersQuery, [...values, limit, offset]);

      const formattedUsers = usersResult.rows.map((row) => ({
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        phone: row.phone,
        role: row.role,
        avatarUrl: row.avatar_url,
        ordersCount: row.orders_count,
        totalSpent: parseFloat(row.total_spent) || 0,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));

      res.status(200).json({
        success: true,
        data: formattedUsers,
        meta: {
          page,
          limit,
          total,
        },
      });
    } else {
      // In-memory fallback
      let userList = Array.from(fallbackProfiles.values());

      if (search) {
        const lowerSearch = search.toLowerCase();
        userList = userList.filter(
          (u) =>
            u.full_name?.toLowerCase().includes(lowerSearch) ||
            u.email?.toLowerCase().includes(lowerSearch)
        );
      }

      if (role && (role === 'admin' || role === 'customer')) {
        userList = userList.filter((u) => u.role === role);
      }

      const total = userList.length;
      const paginated = userList.slice(offset, offset + limit);

      const formattedUsers = paginated.map((u) => {
        const userOrders = fallbackOrders.filter((o) => o.user_id === u.id || o.user_id === u.email);
        const totalSpent = userOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);

        return {
          id: u.id,
          fullName: u.full_name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          avatarUrl: u.avatar_url,
          ordersCount: userOrders.length,
          totalSpent,
          createdAt: u.created_at,
          updatedAt: u.updated_at || u.created_at,
        };
      });

      res.status(200).json({
        success: true,
        data: formattedUsers,
        meta: {
          page,
          limit,
          total,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getAdminUsers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve users. Internal server error.',
    });
  }
};

/**
 * PUT /api/admin/users/:id/role
 * Admin Only: Update a user's role (promote/demote). Prevent admin lockout.
 */
export const updateUserRole = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const targetUserId = req.params.id?.trim();
    const currentAdminId = req.user?.id;
    const { role } = req.body;

    if (!targetUserId) {
      res.status(400).json({
        success: false,
        message: 'Target user ID is required.',
      });
      return;
    }

    if (!role || (role !== 'customer' && role !== 'admin')) {
      res.status(400).json({
        success: false,
        message: "Invalid role specified. Role must be either 'customer' or 'admin'.",
      });
      return;
    }

    // Security check: Prevent an admin from changing their own role to prevent system lockout
    if (currentAdminId && (currentAdminId === targetUserId || targetUserId === '00000000-0000-0000-0000-000000000001')) {
      res.status(400).json({
        success: false,
        message: 'Action denied. You cannot modify your own administrative role.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      const updateResult = await pool.query(
        `UPDATE public.profiles
         SET role = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING id, full_name, email, phone, role, avatar_url, updated_at`,
        [role, targetUserId]
      );

      if (updateResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'User not found in system.',
        });
        return;
      }

      const updatedUser = updateResult.rows[0];

      res.status(200).json({
        success: true,
        message: `User role successfully updated to '${role}'.`,
        data: {
          id: updatedUser.id,
          fullName: updatedUser.full_name,
          email: updatedUser.email,
          phone: updatedUser.phone,
          role: updatedUser.role,
          avatarUrl: updatedUser.avatar_url,
          updatedAt: updatedUser.updated_at,
        },
      });
    } else {
      // In-memory fallback
      let foundUser: any = null;
      for (const u of fallbackProfiles.values()) {
        if (u.id === targetUserId || u.email === targetUserId) {
          foundUser = u;
          break;
        }
      }

      if (!foundUser) {
        res.status(404).json({
          success: false,
          message: 'User not found in system.',
        });
        return;
      }

      foundUser.role = role;
      foundUser.updated_at = new Date().toISOString();

      res.status(200).json({
        success: true,
        message: `User role successfully updated to '${role}'.`,
        data: {
          id: foundUser.id,
          fullName: foundUser.full_name,
          email: foundUser.email,
          phone: foundUser.phone,
          role: foundUser.role,
          avatarUrl: foundUser.avatar_url,
          updatedAt: foundUser.updated_at,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in updateUserRole:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user role. Internal server error.',
    });
  }
};

/**
 * DELETE /api/admin/users/:id
 * Admin Only: Delete user account, clean up transient data, and preserve historical order records (anonymized).
 */
export const deleteUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const targetUserId = req.params.id?.trim();
    const currentAdminId = req.user?.id;

    if (!targetUserId) {
      res.status(400).json({
        success: false,
        message: 'Target user ID is required.',
      });
      return;
    }

    // Security check: Prevent an admin from deleting their own account
    if (currentAdminId && (currentAdminId === targetUserId || targetUserId === '00000000-0000-0000-0000-000000000001')) {
      res.status(400).json({
        success: false,
        message: 'Action denied. You cannot delete your own active administrator account.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      // 1. Verify user exists
      const userCheck = await pool.query('SELECT id, email, full_name FROM public.profiles WHERE id = $1', [targetUserId]);
      if (userCheck.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'User not found.',
        });
        return;
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // 2. Anonymize user details in historical orders so financial records remain intact
        await client.query(
          `UPDATE public.orders
           SET user_id = 'anonymized-user',
               notes = COALESCE(notes, '') || ' [Account deleted by admin]',
               updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $1::text`,
          [targetUserId]
        );

        // 3. Clear active carts, wishlists, saved addresses, and user-specific notifications
        await client.query('DELETE FROM public.cart_items WHERE user_id = $1::text', [targetUserId]);
        await client.query('DELETE FROM public.wishlist WHERE user_id = $1::text', [targetUserId]);
        await client.query('DELETE FROM public.addresses WHERE user_id = $1::text', [targetUserId]);
        await client.query('DELETE FROM public.notifications WHERE user_id = $1', [targetUserId]);

        // 4. Delete user profile
        await client.query('DELETE FROM public.profiles WHERE id = $1', [targetUserId]);

        await client.query('COMMIT');

        res.status(200).json({
          success: true,
          message: 'User account deleted successfully. Historical orders have been anonymized and retained.',
        });
      } catch (dbErr: any) {
        await client.query('ROLLBACK');
        throw dbErr;
      } finally {
        client.release();
      }
    } else {
      // In-memory fallback
      let userKey: string | null = null;
      for (const [key, u] of fallbackProfiles.entries()) {
        if (u.id === targetUserId || u.email === targetUserId) {
          userKey = key;
          break;
        }
      }

      if (!userKey) {
        res.status(404).json({
          success: false,
          message: 'User not found.',
        });
        return;
      }

      // Anonymize historical orders in fallback
      for (const order of fallbackOrders) {
        if (order.user_id === targetUserId || order.user_id === userKey) {
          order.user_id = 'anonymized-user';
          order.notes = (order.notes ? order.notes + ' ' : '') + '[Account deleted by admin]';
        }
      }

      fallbackProfiles.delete(userKey);

      res.status(200).json({
        success: true,
        message: 'User account deleted successfully. Historical orders have been anonymized and retained.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error in deleteUser:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user account. Internal server error.',
    });
  }
};

/**
 * GET /api/admin/users/:id
 * Admin Only: Fetch detailed customer profile with saved addresses and recent orders.
 */
export const getAdminUserById = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const targetUserId = req.params.id?.trim();
    if (!targetUserId) {
      res.status(400).json({
        success: false,
        message: 'Customer ID is required.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      // 1. Fetch user profile
      const userRes = await pool.query(
        `SELECT id, full_name, email, phone, role, avatar_url, created_at, updated_at
         FROM public.profiles
         WHERE id = $1`,
        [targetUserId]
      );

      if (userRes.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Customer not found.',
        });
        return;
      }

      const user = userRes.rows[0];

      // 2. Fetch saved addresses
      const addrRes = await pool.query(
        `SELECT id, user_id, full_name, phone, address, city, postal_code, country,
                special_instructions, is_primary, created_at
         FROM public.addresses
         WHERE user_id = $1::text
         ORDER BY is_primary DESC, created_at DESC`,
        [targetUserId]
      );

      // 3. Fetch user's orders
      const ordersRes = await pool.query(
        `SELECT id, order_number, status, total_amount, payment_method, payment_status, created_at
         FROM public.orders
         WHERE user_id = $1::text
         ORDER BY created_at DESC
         LIMIT 20`,
        [targetUserId]
      );

      const totalSpent = ordersRes.rows.reduce(
        (sum, o) => sum + (parseFloat(o.total_amount) || 0),
        0
      );

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            fullName: user.full_name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            avatarUrl: user.avatar_url,
            createdAt: user.created_at,
            updatedAt: user.updated_at,
          },
          addresses: addrRes.rows,
          orders: ordersRes.rows.map((o) => ({
            id: o.id,
            orderNumber: o.order_number,
            status: o.status,
            totalAmount: parseFloat(o.total_amount) || 0,
            paymentMethod: o.payment_method,
            paymentStatus: o.payment_status,
            createdAt: o.created_at,
          })),
          stats: {
            totalOrders: ordersRes.rows.length,
            totalSpent,
          },
        },
      });
    } else {
      // In-memory fallback
      let user: any = null;
      for (const u of fallbackProfiles.values()) {
        if (u.id === targetUserId || u.email === targetUserId) {
          user = u;
          break;
        }
      }

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'Customer not found.',
        });
        return;
      }

      const addresses = fallbackAddresses.get(user.id) || [];
      const userOrders = fallbackOrders.filter(
        (o) => o.user_id === user.id || o.user_id === user.email
      );

      const totalSpent = userOrders.reduce(
        (sum, o) => sum + (parseFloat(o.total_amount as any) || 0),
        0
      );

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            fullName: user.full_name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            avatarUrl: user.avatar_url,
            createdAt: user.created_at,
            updatedAt: user.updated_at,
          },
          addresses,
          orders: userOrders.map((o) => ({
            id: o.id,
            orderNumber: o.order_number,
            status: o.status,
            totalAmount: o.total_amount,
            paymentMethod: o.payment_method,
            paymentStatus: o.payment_status,
            createdAt: o.created_at,
          })),
          stats: {
            totalOrders: userOrders.length,
            totalSpent,
          },
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error in getAdminUserById:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer details.',
    });
  }
};

