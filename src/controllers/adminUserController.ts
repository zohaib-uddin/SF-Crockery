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
 * Format in-memory fallback users for admin list
 */
const getFallbackAdminUsers = (
  page: number,
  limit: number,
  offset: number,
  search?: string,
  role?: string
) => {
  let userList = Array.from(fallbackProfiles.values());

  if (search) {
    const lowerSearch = search.toLowerCase();
    userList = userList.filter(
      (u) =>
        (u.full_name || u.name || '').toLowerCase().includes(lowerSearch) ||
        (u.email || '').toLowerCase().includes(lowerSearch) ||
        (u.phone || '').toLowerCase().includes(lowerSearch)
    );
  }

  if (role && (role === 'admin' || role === 'customer')) {
    userList = userList.filter((u) => u.role === role);
  }

  const total = userList.length;
  const paginated = userList.slice(offset, offset + limit);

  const formattedUsers = paginated.map((u) => {
    const userOrders = fallbackOrders.filter(
      (o) =>
        String(o.user_id) === String(u.id) ||
        o.user_id === u.email ||
        (typeof o.shipping_address === 'object' && o.shipping_address?.email === u.email)
    );
    const totalSpent = userOrders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

    return {
      id: u.id,
      fullName: u.full_name || u.name || 'Customer',
      email: u.email,
      phone: u.phone || 'N/A',
      role: u.role || 'customer',
      avatarUrl: u.avatar_url || null,
      ordersCount: userOrders.length,
      totalSpent,
      createdAt: u.created_at || new Date().toISOString(),
      updatedAt: u.updated_at || u.created_at || new Date().toISOString(),
    };
  });

  return { total, formattedUsers };
};

/**
 * GET /api/admin/users
 * Admin Only: Fetch paginated list of users with search and total order counts.
 */
export const getAdminUsers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 10));
  const offset = (page - 1) * limit;
  const search = ((req.query.search || req.query.q || '') as string).trim();
  const role = (req.query.role as string)?.trim().toLowerCase();

  try {
    if (!isDbPlaceholder()) {
      try {
        const conditions: string[] = [];
        const values: any[] = [];
        let paramIndex = 1;

        if (search) {
          conditions.push(`(u.name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR u.phone ILIKE $${paramIndex})`);
          values.push(`%${search}%`);
          paramIndex++;
        }

        if (role && (role === 'admin' || role === 'customer')) {
          conditions.push(`u.role = $${paramIndex}`);
          values.push(role);
          paramIndex++;
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // Count total matching users
        const countQuery = `
          SELECT COUNT(*)::int AS total
          FROM users u
          ${whereClause}
        `;
        const countResult = await pool.query(countQuery, values);
        const total = countResult.rows[0]?.total || 0;

        // Fetch users with order count and total spent
        const usersQuery = `
          SELECT 
            u.id::text,
            u.name AS full_name,
            u.email,
            u.phone,
            u.role,
            NULL as avatar_url,
            u.created_at,
            u.updated_at,
            COUNT(o.id)::int AS orders_count,
            COALESCE(SUM(o.total_amount), 0)::numeric AS total_spent
          FROM users u
          LEFT JOIN orders o ON (o.user_id = u.id::text OR o.user_id = u.email)
          ${whereClause}
          GROUP BY u.id, u.name, u.email, u.phone, u.role, u.created_at, u.updated_at
          ORDER BY u.created_at DESC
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
          ordersCount: row.orders_count || 0,
          totalSpent: parseFloat(row.total_spent) || 0,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));

        res.status(200).json({
          success: true,
          data: formattedUsers,
          meta: { page, limit, total },
        });
        return;
      } catch (dbErr: any) {
        console.warn('⚠️ DB query error in getAdminUsers, using memory fallback:', dbErr.message);
      }
    }

    // In-memory fallback
    const { total, formattedUsers } = getFallbackAdminUsers(page, limit, offset, search, role);

    res.status(200).json({
      success: true,
      data: formattedUsers,
      meta: { page, limit, total },
    });
  } catch (error: any) {
    console.error('❌ Error in getAdminUsers:', error);
    const { total, formattedUsers } = getFallbackAdminUsers(page, limit, offset);
    res.status(200).json({
      success: true,
      data: formattedUsers,
      meta: { page, limit, total },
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

    if (currentAdminId && (currentAdminId === targetUserId || targetUserId === '00000000-0000-0000-0000-000000000001')) {
      res.status(400).json({
        success: false,
        message: 'Action denied. You cannot modify your own administrative role.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      try {
        const updateResult = await pool.query(
          `UPDATE users
           SET role = $1, updated_at = CURRENT_TIMESTAMP
           WHERE id::text = $2 OR email = $2
           RETURNING id::text, name AS full_name, email, phone, role, updated_at`,
          [role, targetUserId]
        );

        // Also update profiles table
        await pool.query(
          `UPDATE public.profiles
           SET role = $1, updated_at = CURRENT_TIMESTAMP
           WHERE id::text = $2 OR email = $2`,
          [role, targetUserId]
        ).catch(() => {});

        if (updateResult.rows.length > 0) {
          const updatedUser = updateResult.rows[0];

          // Sync in fallbackProfiles
          for (const u of fallbackProfiles.values()) {
            if (String(u.id) === targetUserId || u.email === targetUserId) {
              u.role = role;
              u.updated_at = new Date().toISOString();
            }
          }

          res.status(200).json({
            success: true,
            message: `User role successfully updated to '${role}'.`,
            data: {
              id: updatedUser.id,
              fullName: updatedUser.full_name,
              email: updatedUser.email,
              phone: updatedUser.phone,
              role: updatedUser.role,
              avatarUrl: null,
              updatedAt: updatedUser.updated_at,
            },
          });
          return;
        }
      } catch (dbErr: any) {
        console.warn('⚠️ DB update error in updateUserRole:', dbErr.message);
      }
    }

    // In-memory fallback
    let foundUser: any = null;
    for (const u of fallbackProfiles.values()) {
      if (String(u.id) === targetUserId || u.email === targetUserId) {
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
        fullName: foundUser.full_name || foundUser.name,
        email: foundUser.email,
        phone: foundUser.phone,
        role: foundUser.role,
        avatarUrl: foundUser.avatar_url || null,
        updatedAt: foundUser.updated_at,
      },
    });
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
 * Admin Only: Delete user account, anonymize historical orders.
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

    if (currentAdminId && (currentAdminId === targetUserId || targetUserId === '00000000-0000-0000-0000-000000000001')) {
      res.status(400).json({
        success: false,
        message: 'Action denied. You cannot delete your own active administrator account.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      try {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');

          await client.query(
            `UPDATE orders
             SET user_id = 'anonymized-user',
                 notes = COALESCE(notes, '') || ' [Account deleted by admin]',
                 updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $1::text`,
            [targetUserId]
          );

          await client.query('DELETE FROM cart_items WHERE user_id = $1::text', [targetUserId]).catch(() => {});
          await client.query('DELETE FROM wishlist WHERE user_id = $1::text', [targetUserId]).catch(() => {});
          await client.query('DELETE FROM addresses WHERE user_id = $1::text', [targetUserId]).catch(() => {});
          await client.query('DELETE FROM notifications WHERE user_id = $1::text', [targetUserId]).catch(() => {});
          await client.query('DELETE FROM users WHERE id::text = $1 OR email = $1', [targetUserId]).catch(() => {});
          await client.query('DELETE FROM public.profiles WHERE id::text = $1 OR email = $1', [targetUserId]).catch(() => {});

          await client.query('COMMIT');

          // Clean memory fallback
          for (const [key, u] of fallbackProfiles.entries()) {
            if (String(u.id) === targetUserId || u.email === targetUserId) {
              fallbackProfiles.delete(key);
              break;
            }
          }

          res.status(200).json({
            success: true,
            message: 'User account deleted successfully. Historical orders have been anonymized and retained.',
          });
          return;
        } catch (dbErr: any) {
          await client.query('ROLLBACK');
          throw dbErr;
        } finally {
          client.release();
        }
      } catch (err: any) {
        console.warn('⚠️ DB deleteUser error, falling back to memory store:', err.message);
      }
    }

    // In-memory fallback
    let userKey: string | null = null;
    for (const [key, u] of fallbackProfiles.entries()) {
      if (String(u.id) === targetUserId || u.email === targetUserId) {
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

    for (const order of fallbackOrders) {
      if (String(order.user_id) === targetUserId || order.user_id === userKey) {
        order.user_id = 'anonymized-user';
        order.notes = (order.notes ? order.notes + ' ' : '') + '[Account deleted by admin]';
      }
    }

    fallbackProfiles.delete(userKey);

    res.status(200).json({
      success: true,
      message: 'User account deleted successfully. Historical orders have been anonymized and retained.',
    });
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
      try {
        const userRes = await pool.query(
          `SELECT id::text, name AS full_name, email, phone, role, NULL as avatar_url, created_at, updated_at
           FROM users
           WHERE id::text = $1 OR email = $1`,
          [targetUserId]
        );

        if (userRes.rows.length > 0) {
          const user = userRes.rows[0];

          const addrRes = await pool.query(
            `SELECT id, user_id, full_name, phone, address, city, postal_code, country,
                    special_instructions, is_primary, created_at
             FROM addresses
             WHERE user_id = $1::text
             ORDER BY is_primary DESC, created_at DESC`,
            [user.id]
          ).catch(() => ({ rows: [] as any[] }));

          const ordersRes = await pool.query(
            `SELECT id, order_number, status, total_amount, payment_method, payment_status, created_at
             FROM orders
             WHERE user_id = $1::text OR user_id = $2
             ORDER BY created_at DESC
             LIMIT 20`,
            [user.id, user.email]
          ).catch(() => ({ rows: [] as any[] }));

          const totalSpent = ordersRes.rows.reduce(
            (sum: number, o: any) => sum + (parseFloat(o.total_amount) || 0),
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
              orders: ordersRes.rows.map((o: any) => ({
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
          return;
        }
      } catch (dbErr: any) {
        console.warn('⚠️ DB getAdminUserById error, falling back to memory store:', dbErr.message);
      }
    }

    // In-memory fallback
    let user: any = null;
    for (const u of fallbackProfiles.values()) {
      if (String(u.id) === targetUserId || u.email === targetUserId) {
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
      (o) => String(o.user_id) === String(user.id) || o.user_id === user.email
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
          fullName: user.full_name || user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          avatarUrl: user.avatar_url || null,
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
  } catch (error: any) {
    console.error('❌ Error in getAdminUserById:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve customer details.',
    });
  }
};
