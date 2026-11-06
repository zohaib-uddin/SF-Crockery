import { z } from 'zod';

/**
 * Schema for Creating a Product (POST /api/products)
 * Supports coercion from string for multipart/form-data compatibility.
 */
export const createProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Product name is required.')
    .min(2, 'Product name must contain at least 2 characters.')
    .max(255, 'Product name cannot exceed 255 characters.'),
  slug: z
    .string()
    .trim()
    .optional(),
  description: z
    .string()
    .trim()
    .optional()
    .nullable(),
  short_description: z
    .string()
    .trim()
    .max(500, 'Short description cannot exceed 500 characters.')
    .optional()
    .nullable(),
  price: z.coerce
    .number()
    .positive('Price must be greater than 0.'),
  compare_price: z.coerce
    .number()
    .positive('Compare price must be greater than 0.')
    .optional()
    .nullable(),
  category_id: z.coerce
    .number()
    .int('Category ID must be a valid integer.')
    .positive('Category ID must be positive.')
    .optional()
    .nullable(),
  stock_quantity: z.coerce
    .number()
    .int('Stock quantity must be an integer.')
    .nonnegative('Stock quantity cannot be negative.')
    .default(0),
  material: z
    .string()
    .trim()
    .max(100, 'Material description cannot exceed 100 characters.')
    .optional()
    .nullable(),
  care_instructions: z
    .string()
    .trim()
    .optional()
    .nullable(),
  images: z
    .union([
      z.array(z.string()),
      z.string(),
    ])
    .optional(),
  is_bestseller: z.coerce
    .boolean()
    .default(false),
  is_featured: z.coerce
    .boolean()
    .default(false),
  is_active: z.coerce
    .boolean()
    .default(true),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;

/**
 * Schema for Updating a Product (PUT /api/products/:id)
 */
export const updateProductSchema = createProductSchema.partial();

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

/**
 * Schema for Querying Products (GET /api/products)
 */
export const productQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(12),
  categoryId: z.coerce.number().int().positive().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().positive().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating_desc']).optional(),
  q: z.string().trim().optional(),
  isFeatured: z.coerce.boolean().optional(),
  isBestseller: z.coerce.boolean().optional(),
});

export type ProductQueryInput = z.infer<typeof productQuerySchema>;
