import { Router } from 'express';
import {
  getProducts,
  getProductById,
  getProductStats,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.ts';
import { authMiddleware } from '../middleware/authMiddleware.ts';
import { adminMiddleware } from '../middleware/adminMiddleware.ts';
import { upload } from '../utils/multer.ts';
import { validateRequest } from '../middleware/validateRequest.ts';
import { createProductSchema } from '../schemas/product.schema.ts';

const router = Router();

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Retrieve a paginated list of catalog products with advanced filtering and search
 *     description: Fetch active crockery, dinner sets, and cookware with category filtering, price bounds, sorting, and ILIKE search.
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *         description: Number of products per page (max 100)
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: integer
 *         description: Filter products by category ID
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Minimum product price in PKR
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Maximum product price in PKR
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, price_asc, price_desc, rating_desc]
 *           default: newest
 *         description: Sorting order
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query matching product name, description, or material
 *       - in: query
 *         name: isFeatured
 *         schema:
 *           type: boolean
 *         description: Filter featured spotlight products
 *       - in: query
 *         name: isBestseller
 *         schema:
 *           type: boolean
 *         description: Filter trending bestseller products
 *     responses:
 *       200:
 *         description: Successfully fetched paginated products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     products:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                             example: 1
 *                           name:
 *                             type: string
 *                             example: Imperial 72-Piece Bone China Dinner Set
 *                           slug:
 *                             type: string
 *                             example: imperial-72-piece-bone-china-dinner-set
 *                           price:
 *                             type: number
 *                             example: 48500
 *                           compare_price:
 *                             type: number
 *                             example: 58000
 *                           category_id:
 *                             type: integer
 *                             example: 1
 *                           images:
 *                             type: array
 *                             items:
 *                               type: string
 *                           rating:
 *                             type: number
 *                             example: 4.9
 *                           stock_quantity:
 *                             type: integer
 *                             example: 14
 *                     totalProducts:
 *                       type: integer
 *                       example: 18
 *                     totalPages:
 *                       type: integer
 *                       example: 2
 *                     currentPage:
 *                       type: integer
 *                       example: 1
 *                     limit:
 *                       type: integer
 *                       example: 12
 *       500:
 *         description: Internal server error while fetching products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 message:
 *                   type: string
 *                   example: Failed to retrieve products. Internal server error.
 */
router.get('/', getProducts);

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Retrieve single product details by ID or slug
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID (integer) or unique slug
 *     responses:
 *       200:
 *         description: Product details retrieved
 *       404:
 *         description: Product not found
 */
router.get('/:id/stats', getProductStats);
router.get('/:id', getProductById);

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Create a new product (Admin Only)
 *     description: Create catalog product with image file uploads (Multer) or image URLs, and automatic Cloudinary hosting.
 *     tags: [Products]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [name, price]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Royal Blue Glazed Ceramic Teapot
 *               price:
 *                 type: number
 *                 example: 3800
 *               stock_quantity:
 *                 type: integer
 *                 example: 25
 *               category_id:
 *                 type: integer
 *                 example: 2
 *               material:
 *                 type: string
 *                 example: Ceramic Stoneware
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Product created successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.post(
  '/',
  authMiddleware,
  adminMiddleware,
  upload.array('images', 5),
  validateRequest(createProductSchema),
  createProduct
);

/**
 * @swagger
 * /api/products/{id}:
 *   put:
 *     summary: Update an existing product (Admin Only)
 *     tags: [Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Product updated
 *       404:
 *         description: Product not found
 */
router.put('/:id', authMiddleware, adminMiddleware, updateProduct);

/**
 * @swagger
 * /api/products/{id}:
 *   delete:
 *     summary: Delete a product (Admin Only)
 *     tags: [Products]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Product deleted
 *       404:
 *         description: Product not found
 */
router.delete('/:id', authMiddleware, adminMiddleware, deleteProduct);

export default router;
