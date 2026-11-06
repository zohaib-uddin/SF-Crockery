import { Router } from 'express';
import {
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
} from '../controllers/addressController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';

const router = Router();

/**
 * @route   GET /api/addresses
 * @desc    Fetch all user shipping addresses (primary address first)
 * @access  Private
 */
router.get('/', authMiddleware, getAddresses);

/**
 * @route   POST /api/addresses
 * @desc    Create new shipping address (handles is_primary toggle)
 * @access  Private
 */
router.post('/', authMiddleware, addAddress);

/**
 * @route   PUT /api/addresses/:id
 * @desc    Update shipping address
 * @access  Private
 */
router.put('/:id', authMiddleware, updateAddress);

/**
 * @route   DELETE /api/addresses/:id
 * @desc    Delete shipping address (auto-promotes another address if primary was removed)
 * @access  Private
 */
router.delete('/:id', authMiddleware, deleteAddress);

export default router;
