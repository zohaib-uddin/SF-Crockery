import { Router } from 'express';
import {
  getAdminUsers,
  getAdminUserById,
  updateUserRole,
  deleteUser,
} from '../controllers/adminUserController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

// Protect all admin user routes
router.use(authMiddleware, adminMiddleware);

/**
 * @route   GET /api/admin/users
 * @desc    Fetch paginated list of users with search and order counts
 * @access  Admin Only
 */
router.get('/', getAdminUsers);

/**
 * @route   GET /api/admin/users/:id
 * @desc    Fetch user details with addresses and order history
 * @access  Admin Only
 */
router.get('/:id', getAdminUserById);

/**
 * @route   PUT /api/admin/users/:id/role
 * @desc    Update a user's role (promote/demote)
 * @access  Admin Only
 */
router.put('/:id/role', updateUserRole);

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Delete a user account and anonymize historical orders
 * @access  Admin Only
 */
router.delete('/:id', deleteUser);

export default router;
