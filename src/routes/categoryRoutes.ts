import { Router } from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';

import { upload } from '../utils/multer.ts';

const router = Router();

/**
 * @route   GET /api/categories
 * @desc    Fetch active categories ordered by display_order
 * @access  Public
 */
router.get('/', getCategories);

/**
 * @route   POST /api/categories
 * @desc    Create a new category (supports icon file upload)
 * @access  Admin Only
 */
router.post('/', authMiddleware, adminMiddleware, upload.single('icon'), createCategory);

/**
 * @route   PUT /api/categories/:id
 * @desc    Update an existing category
 * @access  Admin Only
 */
router.put('/:id', authMiddleware, adminMiddleware, updateCategory);

/**
 * @route   DELETE /api/categories/:id
 * @desc    Delete a category (prevented if linked products exist)
 * @access  Admin Only
 */
router.delete('/:id', authMiddleware, adminMiddleware, deleteCategory);

export default router;
