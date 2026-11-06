import { Router } from 'express';
import {
  getAdminMessages,
  updateAdminMessage,
  deleteAdminMessage,
} from '../controllers/adminMessageController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

const router = Router();

// Protect all admin message routes
router.use(authMiddleware, adminMiddleware);

/**
 * @route   GET /api/admin/messages
 * @desc    Fetch contact messages with filters (is_read, replied, search) and pagination
 * @access  Admin Only
 */
router.get('/', getAdminMessages);

/**
 * @route   PUT /api/admin/messages/:id
 * @desc    Mark a message as is_read = true or replied = true
 * @access  Admin Only
 */
router.put('/:id', updateAdminMessage);

/**
 * @route   DELETE /api/admin/messages/:id
 * @desc    Delete a contact form message
 * @access  Admin Only
 */
router.delete('/:id', deleteAdminMessage);

export default router;
