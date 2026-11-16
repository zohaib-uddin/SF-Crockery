import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { Category, CreateCategoryDTO, UpdateCategoryDTO } from '../types/catalog.ts';
import { uploadToCloudinary } from '../utils/cloudinary.ts';

// Helper to generate a URL-friendly slug
export const generateSlug = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
};

// In-memory fallback categories for development/offline mode
let fallbackCategories: Category[] = [
  {
    id: 1,
    name: 'Dinner Sets',
    slug: 'dinner-sets',
    description: 'Luxury porcelain, bone china, and everyday stoneware dinner sets.',
    image_url: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
    display_order: 1,
    products_count: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    name: 'Glassware & Mugs',
    slug: 'glassware-mugs',
    description: 'Heat-resistant borosilicate carafes, drinking tumblers, and crystal goblets.',
    image_url: 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80',
    display_order: 2,
    products_count: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: 3,
    name: 'Cookware',
    slug: 'cookware',
    description: 'Multi-ply stainless steel pots, die-cast non-stick pans, and woks.',
    image_url: 'https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80',
    display_order: 3,
    products_count: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: 4,
    name: 'Serveware & Trays',
    slug: 'serveware-trays',
    description: 'Serving platters, porcelain bowls, and melamine serving trays.',
    image_url: 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&w=800&q=80',
    display_order: 4,
    products_count: 3,
    created_at: new Date().toISOString(),
  },
  {
    id: 5,
    name: 'Cutlery & Utensils',
    slug: 'cutlery-utensils',
    description: 'Mirror-polished stainless steel flatware and silicone kitchen utensils.',
    image_url: 'https://images.unsplash.com/photo-1584346133934-a3afd2a33c4c?auto=format&fit=crop&w=800&q=80',
    display_order: 5,
    products_count: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: 6,
    name: 'Tea & Coffee Sets',
    slug: 'tea-coffee-sets',
    description: 'Fine ceramic teapots, cup & saucer duos, and coffee mugs.',
    image_url: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=800&q=80',
    display_order: 6,
    products_count: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: 7,
    name: 'Food Storage',
    slug: 'food-storage',
    description: 'Airtight borosilicate glass containers, stainless lunchboxes and jars.',
    image_url: 'https://images.unsplash.com/photo-1584346133934-a3afd2a33c4c?auto=format&fit=crop&w=800&q=80',
    display_order: 7,
    products_count: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: 8,
    name: 'Kitchen Storage & Org',
    slug: 'kitchen-storage-org',
    description: 'Multi-tier dish drying racks, rotating spice carousels and organizers.',
    image_url: 'https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80',
    display_order: 8,
    products_count: 2,
    created_at: new Date().toISOString(),
  },
];

let nextCategoryId = 9;

/**
 * Check if the database connection string is a placeholder
 */
const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/categories
 * Public: Fetch all categories.
 * Ordered by display_order ASC.
 * By default returns only categories actively being used (having at least 1 active product).
 */
export const getCategories = async (req: Request, res: Response): Promise<void> => {
  try {
    const includeAll = req.query.includeAll === 'true';

    if (!isDbPlaceholder()) {
      // Ensure display_order column exists in PostgreSQL
      await pool.query('ALTER TABLE categories ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;').catch(() => {});
      await pool.query('ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url TEXT;').catch(() => {});

      let query = `
        SELECT c.id, c.name, c.slug, c.description, c.image_url,
               COALESCE(c.display_order, 0) AS display_order, c.created_at,
               COUNT(p.id)::int AS products_count
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id
        GROUP BY c.id, c.name, c.slug, c.description, c.image_url, c.display_order, c.created_at
        ORDER BY COALESCE(c.display_order, 0) ASC, c.id ASC
      `;

      let result;
      try {
        result = await pool.query(query);
      } catch (dbErr: any) {
        console.warn('Retrying category query with safe fallback schema:', dbErr.message);
        result = await pool.query(`
          SELECT c.id, c.name, c.slug, c.description, c.image_url,
                 0 AS display_order, c.created_at,
                 COUNT(p.id)::int AS products_count
          FROM categories c
          LEFT JOIN products p ON p.category_id = c.id
          GROUP BY c.id, c.name, c.slug, c.description, c.image_url, c.created_at
          ORDER BY c.id ASC
        `);
      }

      res.status(200).json({
        success: true,
        data: result.rows,
      });
      return;
    } else {
      // In-memory fallback
      let data = [...fallbackCategories];
      if (!includeAll) {
        data = data.filter((c) => (c.products_count ?? 1) > 0);
      }
      data.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

      res.status(200).json({
        success: true,
        data,
      });
    }
  } catch (error: any) {
    console.error('❌ Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve categories. Internal server error.',
    });
  }
};

/**
 * POST /api/categories
 * Admin Only: Create a new category.
 * Accepts name, slug, display_order, description, image_url.
 * Auto-generates slug if not provided. Checks for duplicate slugs.
 */
export const createCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, slug, display_order, description, image_url, icon }: CreateCategoryDTO = req.body;

    if (!name || typeof name !== 'string' || name.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Category name is required.',
      });
      return;
    }

    // Handle Cloudinary upload if an icon file was provided via Multer
    let finalIconUrl: string | null = icon || null;
    const file = req.file as Express.Multer.File | undefined;
    if (file && file.buffer) {
      finalIconUrl = await uploadToCloudinary(file.buffer, 'sm-crockery/categories');
    }

    const trimmedName = name.trim();
    const finalSlug = slug && slug.trim() !== '' ? generateSlug(slug) : generateSlug(trimmedName);
    const order = typeof display_order === 'number'
      ? display_order
      : (typeof display_order === 'string' ? parseInt(display_order, 10) : 0);
    const finalImageUrl = image_url || finalIconUrl || null;

    if (!isDbPlaceholder()) {
      // Check for duplicate slug
      const duplicateCheck = await pool.query(
        'SELECT id FROM categories WHERE slug = $1',
        [finalSlug]
      );

      if (duplicateCheck.rows.length > 0) {
        res.status(400).json({
          success: false,
          message: 'Category slug already exists. Please choose a unique name or slug.',
        });
        return;
      }

      const insertResult = await pool.query(
        `INSERT INTO categories (name, slug, description, image_url, icon, display_order)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, name, slug, description, image_url, icon, display_order, created_at`,
        [trimmedName, finalSlug, description || null, finalImageUrl, finalIconUrl, order]
      );

      const createdCategory = insertResult.rows[0];

      res.status(201).json({
        success: true,
        message: 'Category created successfully.',
        data: createdCategory,
      });
    } else {
      // In-memory fallback
      const exists = fallbackCategories.some((c) => c.slug === finalSlug);
      if (exists) {
        res.status(400).json({
          success: false,
          message: 'Category slug already exists. Please choose a unique name or slug.',
        });
        return;
      }

      const newCategory: Category = {
        id: nextCategoryId++,
        name: trimmedName,
        slug: finalSlug,
        description: description || null,
        image_url: finalImageUrl,
        icon: finalIconUrl,
        display_order: order,
        products_count: 0,
        created_at: new Date().toISOString(),
      };

      fallbackCategories.push(newCategory);

      res.status(201).json({
        success: true,
        message: 'Category created successfully.',
        data: newCategory,
      });
    }
  } catch (error: any) {
    console.error('❌ Error creating category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create category. Internal server error.',
    });
  }
};

/**
 * PUT /api/categories/:id
 * Admin Only: Update an existing category.
 * Accepts partial updates. Ensures slug does not conflict.
 */
export const updateCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const categoryId = parseInt(req.params.id, 10);
    if (isNaN(categoryId) || categoryId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid category ID provided.',
      });
      return;
    }

    const { name, slug, display_order, description, image_url }: UpdateCategoryDTO = req.body;

    if (!isDbPlaceholder()) {
      // Check if category exists
      const existingRes = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId]);
      if (existingRes.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Category not found.',
        });
        return;
      }

      const current = existingRes.rows[0];

      // Determine final slug
      let finalSlug = current.slug;
      if (slug !== undefined && slug.trim() !== '') {
        finalSlug = generateSlug(slug);
      } else if (name !== undefined && name.trim() !== '' && slug === undefined) {
        finalSlug = generateSlug(name);
      }

      // Check for slug conflicts with other categories
      if (finalSlug !== current.slug) {
        const slugCheck = await pool.query(
          'SELECT id FROM categories WHERE slug = $1 AND id != $2',
          [finalSlug, categoryId]
        );
        if (slugCheck.rows.length > 0) {
          res.status(400).json({
            success: false,
            message: 'Category slug conflicts with an existing category.',
          });
          return;
        }
      }

      const updatedName = name !== undefined ? name.trim() : current.name;
      const updatedDescription = description !== undefined ? description : current.description;
      const updatedImageUrl = image_url !== undefined ? image_url : current.image_url;
      const updatedOrder = display_order !== undefined ? display_order : current.display_order;

      const updateRes = await pool.query(
        `UPDATE categories
         SET name = $1,
             slug = $2,
             description = $3,
             image_url = $4,
             display_order = $5
         WHERE id = $6
         RETURNING id, name, slug, description, image_url, display_order, created_at`,
        [updatedName, finalSlug, updatedDescription, updatedImageUrl, updatedOrder, categoryId]
      );

      res.status(200).json({
        success: true,
        message: 'Category updated successfully.',
        data: updateRes.rows[0],
      });
    } else {
      // In-memory fallback
      const catIndex = fallbackCategories.findIndex((c) => c.id === categoryId);
      if (catIndex === -1) {
        res.status(404).json({
          success: false,
          message: 'Category not found.',
        });
        return;
      }

      const current = fallbackCategories[catIndex];
      let finalSlug = current.slug;
      if (slug !== undefined && slug.trim() !== '') {
        finalSlug = generateSlug(slug);
      } else if (name !== undefined && name.trim() !== '' && slug === undefined) {
        finalSlug = generateSlug(name);
      }

      if (finalSlug !== current.slug) {
        const conflict = fallbackCategories.some((c) => c.slug === finalSlug && c.id !== categoryId);
        if (conflict) {
          res.status(400).json({
            success: false,
            message: 'Category slug conflicts with an existing category.',
          });
          return;
        }
      }

      const updatedCategory: Category = {
        ...current,
        name: name !== undefined ? name.trim() : current.name,
        slug: finalSlug,
        description: description !== undefined ? description : current.description,
        image_url: image_url !== undefined ? image_url : current.image_url,
        display_order: display_order !== undefined ? display_order : current.display_order,
      };

      fallbackCategories[catIndex] = updatedCategory;

      res.status(200).json({
        success: true,
        message: 'Category updated successfully.',
        data: updatedCategory,
      });
    }
  } catch (error: any) {
    console.error('❌ Error updating category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update category. Internal server error.',
    });
  }
};

/**
 * DELETE /api/categories/:id
 * Admin Only: Delete a category.
 * Prevents deletion if products are linked to category_id.
 */
export const deleteCategory = async (req: Request, res: Response): Promise<void> => {
  try {
    const categoryId = parseInt(req.params.id, 10);
    if (isNaN(categoryId) || categoryId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid category ID provided.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      // 1. Check if category exists
      const catCheck = await pool.query('SELECT id FROM categories WHERE id = $1', [categoryId]);
      if (catCheck.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Category not found.',
        });
        return;
      }

      // 2. Check if any products are linked to this category_id
      const productsCheck = await pool.query(
        'SELECT COUNT(*)::int AS count FROM products WHERE category_id = $1',
        [categoryId]
      );

      const count = parseInt(productsCheck.rows[0].count, 10);
      if (count > 0) {
        res.status(400).json({
          success: false,
          message: 'Cannot delete category with existing products.',
        });
        return;
      }

      // 3. Safe delete
      await pool.query('DELETE FROM categories WHERE id = $1', [categoryId]);

      res.status(200).json({
        success: true,
        message: 'Category deleted successfully.',
      });
    } else {
      // In-memory fallback
      const catIndex = fallbackCategories.findIndex((c) => c.id === categoryId);
      if (catIndex === -1) {
        res.status(404).json({
          success: false,
          message: 'Category not found.',
        });
        return;
      }

      const current = fallbackCategories[catIndex];
      if ((current.products_count ?? 0) > 0) {
        res.status(400).json({
          success: false,
          message: 'Cannot delete category with existing products.',
        });
        return;
      }

      fallbackCategories.splice(catIndex, 1);

      res.status(200).json({
        success: true,
        message: 'Category deleted successfully.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error deleting category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete category. Internal server error.',
    });
  }
};
