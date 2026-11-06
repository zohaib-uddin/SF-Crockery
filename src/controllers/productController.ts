import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { Product, CreateProductDTO, UpdateProductDTO } from '../types/catalog.ts';
import { generateSlug } from './categoryController.ts';
import { uploadToCloudinary } from '../utils/cloudinary.ts';

// In-memory fallback products for offline development mode
let fallbackProducts: Product[] = [
  {
    id: 1,
    name: 'Imperial 72-Piece Bone China Dinner Set',
    slug: 'imperial-72-piece-bone-china-dinner-set',
    description: 'A masterpiece of dining elegance. Crafted from Grade-A bone china with 24K gold filigree borders, this comprehensive 72-piece set caters to 12 persons with royal grandeur.',
    short_description: '72-piece royal bone china dinner set with 24K gold trim for 12 persons.',
    price: 48500,
    compare_price: 58000,
    category_id: 1,
    category_name: 'Dinner Sets',
    category_slug: 'dinner-sets',
    images: [
      'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80'
    ],
    material: 'Grade-A Bone China',
    care_instructions: 'Hand wash recommended with mild detergent. Not microwave safe due to 24K gold lining.',
    stock_quantity: 14,
    is_bestseller: true,
    is_featured: true,
    rating: 4.9,
    reviews_count: 38,
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    name: 'Nordic Matte Glaze 32-Piece Ceramic Set',
    slug: 'nordic-matte-glaze-32-piece-ceramic-set',
    description: 'Modern minimalist dining with Scandinavian aesthetics. Hand-dipped stoneware featuring scratch-resistant matte glaze and organic textured rims.',
    short_description: 'Contemporary 32-piece stoneware dinner service for 6 persons.',
    price: 19800,
    compare_price: 24500,
    category_id: 1,
    category_name: 'Dinner Sets',
    category_slug: 'dinner-sets',
    images: [
      'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'
    ],
    material: 'High-Fired Ceramic Stoneware',
    care_instructions: 'Dishwasher and microwave safe. Oven safe up to 220°C.',
    stock_quantity: 26,
    is_bestseller: true,
    is_featured: false,
    rating: 4.8,
    reviews_count: 52,
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    name: 'Borosilicate Glass Pitcher with 6 Ribbed Glasses',
    slug: 'borosilicate-glass-pitcher-with-6-ribbed-glasses',
    description: 'Ultra-clear thermal shock-resistant borosilicate glass pitcher with natural bamboo lid and stainless steel strainer, paired with 6 aesthetic fluted tumblers.',
    short_description: '1.8L thermal-resistant glass pitcher with 6 ribbed tumblers.',
    price: 4950,
    compare_price: 6500,
    category_id: 2,
    category_name: 'Glassware & Mugs',
    category_slug: 'glassware-mugs',
    images: [
      'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80'
    ],
    material: 'Borosilicate Glass & Bamboo',
    care_instructions: 'Glass is dishwasher safe. Wipe bamboo lid with damp cloth.',
    stock_quantity: 40,
    is_bestseller: false,
    is_featured: true,
    rating: 4.7,
    reviews_count: 29,
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 4,
    name: 'Granite Tri-Ply Die-Cast Cookware Set (10 Pcs)',
    slug: 'granite-tri-ply-die-cast-cookware-set-10-pcs',
    description: 'German Greblon C3+ non-stick granite coating over heavy gauge die-cast aluminum core. Includes casseroles, saute pan, saucepan, and heat-resistant glass lids.',
    short_description: 'Non-stick granite 10-piece pot and pan collection with induction base.',
    price: 28500,
    compare_price: 34000,
    category_id: 3,
    category_name: 'Cookware',
    category_slug: 'cookware',
    images: [
      'https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80'
    ],
    material: 'Greblon Granite & Die-Cast Aluminum',
    care_instructions: 'Use wooden or silicone utensils. Do not use abrasive steel scrubbers.',
    stock_quantity: 18,
    is_bestseller: true,
    is_featured: true,
    rating: 4.9,
    reviews_count: 44,
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

let nextProductId = 5;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

/**
 * GET /api/products
 * Public: Advanced Filtering, Search, Sorting, and Pagination.
 */
export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string, 10) || 12));
    const offset = (page - 1) * limit;

    const {
      categoryId,
      minPrice,
      maxPrice,
      isFeatured,
      isBestseller,
      sort,
      q,
      includeInactive,
    } = req.query;

    if (!isDbPlaceholder()) {
      // Use INNER JOIN if filtering by categoryId to ensure valid category, else LEFT JOIN
      const hasCategoryFilter = Boolean(categoryId && !isNaN(parseInt(categoryId as string, 10)));
      const joinType = hasCategoryFilter ? 'INNER JOIN' : 'LEFT JOIN';

      const conditions: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      // Active filter: default to active products unless explicitly requested
      if (includeInactive !== 'true') {
        conditions.push(`p.is_active = true`);
      }

      // Category filter
      if (hasCategoryFilter) {
        conditions.push(`p.category_id = $${paramIndex}`);
        values.push(parseInt(categoryId as string, 10));
        paramIndex++;
      }

      // Min price
      if (minPrice !== undefined && !isNaN(parseFloat(minPrice as string))) {
        conditions.push(`p.price >= $${paramIndex}`);
        values.push(parseFloat(minPrice as string));
        paramIndex++;
      }

      // Max price
      if (maxPrice !== undefined && !isNaN(parseFloat(maxPrice as string))) {
        conditions.push(`p.price <= $${paramIndex}`);
        values.push(parseFloat(maxPrice as string));
        paramIndex++;
      }

      // Featured tag
      if (isFeatured === 'true' || isFeatured === '1') {
        conditions.push(`p.is_featured = true`);
      }

      // Bestseller tag
      if (isBestseller === 'true' || isBestseller === '1') {
        conditions.push(`p.is_bestseller = true`);
      }

      // Search query using ILIKE
      if (q && typeof q === 'string' && q.trim() !== '') {
        const searchPattern = `%${q.trim()}%`;
        conditions.push(
          `(p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex} OR p.short_description ILIKE $${paramIndex})`
        );
        values.push(searchPattern);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Sorting
      let orderClause = 'ORDER BY p.created_at DESC, p.id DESC';
      if (sort === 'price_asc') {
        orderClause = 'ORDER BY p.price ASC, p.id DESC';
      } else if (sort === 'price_desc') {
        orderClause = 'ORDER BY p.price DESC, p.id DESC';
      } else if (sort === 'rating_desc') {
        orderClause = 'ORDER BY p.rating DESC, p.reviews_count DESC, p.id DESC';
      } else if (sort === 'newest') {
        orderClause = 'ORDER BY p.created_at DESC, p.id DESC';
      }

      // Count total products
      const countQuery = `
        SELECT COUNT(*)::int AS total
        FROM products p
        ${joinType} categories c ON p.category_id = c.id
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, values);
      const totalProducts = parseInt(countResult.rows[0]?.total || '0', 10);
      const totalPages = Math.max(1, Math.ceil(totalProducts / limit));

      // Fetch paginated products
      const productsQuery = `
        SELECT p.id, p.name, p.slug, p.description, p.short_description,
               p.price, p.compare_price, p.category_id, p.images,
               p.material, p.care_instructions, p.stock_quantity,
               p.is_bestseller, p.is_featured, p.rating, p.reviews_count,
               p.is_active, p.created_at, p.updated_at,
               c.name AS category_name, c.slug AS category_slug
        FROM products p
        ${joinType} categories c ON p.category_id = c.id
        ${whereClause}
        ${orderClause}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;
      const queryValues = [...values, limit, offset];
      const productsResult = await pool.query(productsQuery, queryValues);

      res.status(200).json({
        success: true,
        data: {
          products: productsResult.rows,
          totalProducts,
          totalPages,
          currentPage: page,
          limit,
        },
      });
    } else {
      // In-memory fallback
      let filtered = [...fallbackProducts];

      if (includeInactive !== 'true') {
        filtered = filtered.filter((p) => p.is_active !== false);
      }

      if (categoryId && !isNaN(parseInt(categoryId as string, 10))) {
        filtered = filtered.filter((p) => p.category_id === parseInt(categoryId as string, 10));
      }

      if (minPrice !== undefined && !isNaN(parseFloat(minPrice as string))) {
        filtered = filtered.filter((p) => Number(p.price) >= parseFloat(minPrice as string));
      }

      if (maxPrice !== undefined && !isNaN(parseFloat(maxPrice as string))) {
        filtered = filtered.filter((p) => Number(p.price) <= parseFloat(maxPrice as string));
      }

      if (isFeatured === 'true' || isFeatured === '1') {
        filtered = filtered.filter((p) => p.is_featured);
      }

      if (isBestseller === 'true' || isBestseller === '1') {
        filtered = filtered.filter((p) => p.is_bestseller);
      }

      if (q && typeof q === 'string' && q.trim() !== '') {
        const queryTerm = q.trim().toLowerCase();
        filtered = filtered.filter(
          (p) =>
            p.name.toLowerCase().includes(queryTerm) ||
            (p.description && p.description.toLowerCase().includes(queryTerm)) ||
            (p.short_description && p.short_description.toLowerCase().includes(queryTerm))
        );
      }

      // Sort
      if (sort === 'price_asc') {
        filtered.sort((a, b) => Number(a.price) - Number(b.price));
      } else if (sort === 'price_desc') {
        filtered.sort((a, b) => Number(b.price) - Number(a.price));
      } else if (sort === 'rating_desc') {
        filtered.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
      } else {
        filtered.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      }

      const totalProducts = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalProducts / limit));
      const paginated = filtered.slice(offset, offset + limit);

      res.status(200).json({
        success: true,
        data: {
          products: paginated,
          totalProducts,
          totalPages,
          currentPage: page,
          limit,
        },
      });
    }
  } catch (error: any) {
    console.error('❌ Error fetching products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve products. Internal server error.',
    });
  }
};

/**
 * GET /api/products/:id
 * Public: Fetch a single product by numeric ID or slug.
 * Joins category table to include category name.
 */
export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id || id.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Product ID or slug is required.',
      });
      return;
    }

    const trimmedParam = id.trim();
    const isNumeric = /^\d+$/.test(trimmedParam);

    if (!isDbPlaceholder()) {
      let query: string;
      let params: any[];

      if (isNumeric) {
        query = `
          SELECT p.id, p.name, p.slug, p.description, p.short_description,
                 p.price, p.compare_price, p.category_id, p.images,
                 p.material, p.care_instructions, p.stock_quantity,
                 p.is_bestseller, p.is_featured, p.rating, p.reviews_count,
                 p.is_active, p.created_at, p.updated_at,
                 c.name AS category_name, c.slug AS category_slug
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          WHERE (p.id = $1 OR p.slug = $2) AND p.is_active = true
        `;
        params = [parseInt(trimmedParam, 10), trimmedParam];
      } else {
        query = `
          SELECT p.id, p.name, p.slug, p.description, p.short_description,
                 p.price, p.compare_price, p.category_id, p.images,
                 p.material, p.care_instructions, p.stock_quantity,
                 p.is_bestseller, p.is_featured, p.rating, p.reviews_count,
                 p.is_active, p.created_at, p.updated_at,
                 c.name AS category_name, c.slug AS category_slug
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          WHERE p.slug = $1 AND p.is_active = true
        `;
        params = [trimmedParam];
      }

      const result = await pool.query(query, params);

      if (result.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Product not found or is currently inactive.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: result.rows[0],
      });
    } else {
      // In-memory fallback
      const product = fallbackProducts.find(
        (p) =>
          (isNumeric && p.id === parseInt(trimmedParam, 10)) ||
          p.slug.toLowerCase() === trimmedParam.toLowerCase()
      );

      if (!product || product.is_active === false) {
        res.status(404).json({
          success: false,
          message: 'Product not found or is currently inactive.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: product,
      });
    }
  } catch (error: any) {
    console.error('❌ Error retrieving product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve product. Internal server error.',
    });
  }
};

/**
 * POST /api/products
 * Admin Only: Create a new product.
 */
export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const body = req.body || {};
    const files = req.files as Express.Multer.File[] | undefined;

    const {
      name,
      slug,
      description,
      short_description,
      material,
      care_instructions,
    } = body;

    const parsedPrice = body.price !== undefined && body.price !== '' ? Number(body.price) : undefined;
    const parsedComparePrice = body.compare_price !== undefined && body.compare_price !== '' && body.compare_price !== null ? Number(body.compare_price) : undefined;
    const parsedStock = body.stock_quantity !== undefined && body.stock_quantity !== '' ? parseInt(String(body.stock_quantity), 10) : 0;
    const parsedCategoryId = body.category_id !== undefined && body.category_id !== '' && body.category_id !== null ? parseInt(String(body.category_id), 10) : null;
    const is_bestseller = body.is_bestseller === true || body.is_bestseller === 'true' || body.is_bestseller === '1';
    const is_featured = body.is_featured === true || body.is_featured === 'true' || body.is_featured === '1';
    const is_active = body.is_active === undefined || body.is_active === '' ? true : (body.is_active === true || body.is_active === 'true' || body.is_active === '1');

    // Required validation
    if (!name || typeof name !== 'string' || name.trim() === '') {
      res.status(400).json({
        success: false,
        message: 'Product name is required.',
      });
      return;
    }

    if (parsedPrice === undefined || isNaN(parsedPrice) || parsedPrice < 0) {
      res.status(400).json({
        success: false,
        message: 'Product price is required and cannot be negative.',
      });
      return;
    }

    if (isNaN(parsedStock) || parsedStock < 0) {
      res.status(400).json({
        success: false,
        message: 'Stock quantity cannot be negative.',
      });
      return;
    }

    if (parsedComparePrice !== undefined && (isNaN(parsedComparePrice) || parsedComparePrice < 0)) {
      res.status(400).json({
        success: false,
        message: 'Compare price cannot be negative.',
      });
      return;
    }

    // Process file uploads via Cloudinary
    let uploadedImageUrls: string[] = [];
    if (files && Array.isArray(files) && files.length > 0) {
      for (const file of files) {
        const url = await uploadToCloudinary(file.buffer, 'sm-crockery/products');
        uploadedImageUrls.push(url);
      }
    }

    // Combine with any image URLs provided in body
    let bodyImages: string[] = [];
    if (body.images) {
      if (Array.isArray(body.images)) {
        bodyImages = body.images.filter((img: any) => typeof img === 'string' && img.trim() !== '');
      } else if (typeof body.images === 'string') {
        try {
          const parsed = JSON.parse(body.images);
          if (Array.isArray(parsed)) {
            bodyImages = parsed.filter((img: any) => typeof img === 'string' && img.trim() !== '');
          } else {
            bodyImages = [body.images.trim()];
          }
        } catch {
          bodyImages = [body.images.trim()];
        }
      }
    }

    const validImages = [...uploadedImageUrls, ...bodyImages];

    const trimmedName = name.trim();
    let finalSlug = slug && slug.trim() !== '' ? generateSlug(slug) : generateSlug(trimmedName);

    if (!isDbPlaceholder()) {
      // Validate category_id exists if provided
      let finalCategoryId: number | null = null;
      if (parsedCategoryId !== null) {
        const catCheck = await pool.query('SELECT id FROM categories WHERE id = $1', [parsedCategoryId]);
        if (catCheck.rows.length === 0) {
          res.status(400).json({
            success: false,
            message: 'Provided category_id does not exist.',
          });
          return;
        }
        finalCategoryId = parsedCategoryId;
      }

      // Check slug uniqueness; append random suffix if collision
      const slugCheck = await pool.query('SELECT id FROM products WHERE slug = $1', [finalSlug]);
      if (slugCheck.rows.length > 0) {
        finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
      }

      const insertQuery = `
        INSERT INTO products (
          name, slug, description, short_description, price, compare_price,
          category_id, images, stock_quantity, is_bestseller, is_featured,
          is_active, material, care_instructions
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14
        )
        RETURNING *
      `;

      const insertResult = await pool.query(insertQuery, [
        trimmedName,
        finalSlug,
        description || null,
        short_description || null,
        parsedPrice,
        parsedComparePrice || null,
        finalCategoryId,
        validImages,
        parsedStock,
        Boolean(is_bestseller),
        Boolean(is_featured),
        Boolean(is_active),
        material || null,
        care_instructions || null,
      ]);

      const createdProduct = insertResult.rows[0];

      res.status(201).json({
        success: true,
        message: 'Product created successfully.',
        data: createdProduct,
      });
    } else {
      // In-memory fallback
      if (fallbackProducts.some((p) => p.slug === finalSlug)) {
        finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
      }

      const newProduct: Product = {
        id: nextProductId++,
        name: trimmedName,
        slug: finalSlug,
        description: description || null,
        short_description: short_description || null,
        price: parsedPrice,
        compare_price: parsedComparePrice || null,
        category_id: parsedCategoryId,
        images: validImages,
        stock_quantity: parsedStock,
        is_bestseller: Boolean(is_bestseller),
        is_featured: Boolean(is_featured),
        is_active: Boolean(is_active),
        material: material || null,
        care_instructions: care_instructions || null,
        rating: 0.0,
        reviews_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      fallbackProducts.unshift(newProduct);

      res.status(201).json({
        success: true,
        message: 'Product created successfully.',
        data: newProduct,
      });
    }
  } catch (error: any) {
    console.error('❌ Error creating product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create product. Internal server error.',
    });
  }
};

/**
 * PUT /api/products/:id
 * Admin Only: Update an existing product.
 */
export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const productId = parseInt(req.params.id, 10);
    if (isNaN(productId) || productId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid product ID provided.',
      });
      return;
    }

    const {
      name,
      slug,
      description,
      short_description,
      price,
      compare_price,
      category_id,
      images,
      stock_quantity,
      is_bestseller,
      is_featured,
      is_active,
      material,
      care_instructions,
    }: UpdateProductDTO = req.body;

    // Validate non-negative values if provided
    if (price !== undefined && (typeof price !== 'number' || price < 0)) {
      res.status(400).json({
        success: false,
        message: 'Product price cannot be negative.',
      });
      return;
    }

    if (stock_quantity !== undefined && (typeof stock_quantity !== 'number' || stock_quantity < 0)) {
      res.status(400).json({
        success: false,
        message: 'Stock quantity cannot be negative.',
      });
      return;
    }

    if (compare_price !== undefined && compare_price !== null && (typeof compare_price !== 'number' || compare_price < 0)) {
      res.status(400).json({
        success: false,
        message: 'Compare price cannot be negative.',
      });
      return;
    }

    if (images !== undefined && !Array.isArray(images)) {
      res.status(400).json({
        success: false,
        message: 'Images must be an array of image URL strings.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      // 1. Verify product exists
      const existingRes = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
      if (existingRes.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Product not found.',
        });
        return;
      }
      const current = existingRes.rows[0];

      // 2. Ensure category_id exists if provided
      if (category_id !== undefined && category_id !== null) {
        const catCheck = await pool.query('SELECT id FROM categories WHERE id = $1', [category_id]);
        if (catCheck.rows.length === 0) {
          res.status(400).json({
            success: false,
            message: 'Selected category does not exist.',
          });
          return;
        }
      }

      // 3. Determine slug and check conflicts
      let finalSlug = current.slug;
      if (slug !== undefined && slug.trim() !== '') {
        finalSlug = generateSlug(slug);
      } else if (name !== undefined && name.trim() !== '' && slug === undefined) {
        finalSlug = generateSlug(name);
      }

      if (finalSlug !== current.slug) {
        const slugCheck = await pool.query(
          'SELECT id FROM products WHERE slug = $1 AND id != $2',
          [finalSlug, productId]
        );
        if (slugCheck.rows.length > 0) {
          res.status(400).json({
            success: false,
            message: 'Product slug conflicts with an existing product.',
          });
          return;
        }
      }

      // 4. Update fields
      const updatedImages = images !== undefined ? images : current.images;

      const updateQuery = `
        UPDATE products
        SET name = COALESCE($1, name),
            slug = COALESCE($2, slug),
            description = COALESCE($3, description),
            short_description = COALESCE($4, short_description),
            price = COALESCE($5, price),
            compare_price = $6,
            category_id = COALESCE($7, category_id),
            images = $8,
            stock_quantity = COALESCE($9, stock_quantity),
            is_bestseller = COALESCE($10, is_bestseller),
            is_featured = COALESCE($11, is_featured),
            is_active = COALESCE($12, is_active),
            material = COALESCE($13, material),
            care_instructions = COALESCE($14, care_instructions),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $15
        RETURNING *
      `;

      const updateValues = [
        name !== undefined ? name.trim() : null,
        finalSlug,
        description !== undefined ? description : null,
        short_description !== undefined ? short_description : null,
        price !== undefined ? price : null,
        compare_price !== undefined ? compare_price : current.compare_price,
        category_id !== undefined ? category_id : null,
        updatedImages,
        stock_quantity !== undefined ? stock_quantity : null,
        is_bestseller !== undefined ? Boolean(is_bestseller) : null,
        is_featured !== undefined ? Boolean(is_featured) : null,
        is_active !== undefined ? Boolean(is_active) : null,
        material !== undefined ? material : null,
        care_instructions !== undefined ? care_instructions : null,
        productId,
      ];

      const updateResult = await pool.query(updateQuery, updateValues);

      res.status(200).json({
        success: true,
        message: 'Product updated successfully.',
        data: updateResult.rows[0],
      });
    } else {
      // In-memory fallback
      const prodIndex = fallbackProducts.findIndex((p) => p.id === productId);
      if (prodIndex === -1) {
        res.status(404).json({
          success: false,
          message: 'Product not found.',
        });
        return;
      }

      const current = fallbackProducts[prodIndex];
      let finalSlug = current.slug;
      if (slug !== undefined && slug.trim() !== '') {
        finalSlug = generateSlug(slug);
      } else if (name !== undefined && name.trim() !== '' && slug === undefined) {
        finalSlug = generateSlug(name);
      }

      const updatedProduct: Product = {
        ...current,
        name: name !== undefined ? name.trim() : current.name,
        slug: finalSlug,
        description: description !== undefined ? description : current.description,
        short_description: short_description !== undefined ? short_description : current.short_description,
        price: price !== undefined ? price : current.price,
        compare_price: compare_price !== undefined ? compare_price : current.compare_price,
        category_id: category_id !== undefined ? category_id : current.category_id,
        images: images !== undefined ? images : current.images,
        stock_quantity: stock_quantity !== undefined ? stock_quantity : current.stock_quantity,
        is_bestseller: is_bestseller !== undefined ? Boolean(is_bestseller) : current.is_bestseller,
        is_featured: is_featured !== undefined ? Boolean(is_featured) : current.is_featured,
        is_active: is_active !== undefined ? Boolean(is_active) : current.is_active,
        material: material !== undefined ? material : current.material,
        care_instructions: care_instructions !== undefined ? care_instructions : current.care_instructions,
        updated_at: new Date().toISOString(),
      };

      fallbackProducts[prodIndex] = updatedProduct;

      res.status(200).json({
        success: true,
        message: 'Product updated successfully.',
        data: updatedProduct,
      });
    }
  } catch (error: any) {
    console.error('❌ Error updating product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product. Internal server error.',
    });
  }
};

/**
 * DELETE /api/products/:id
 * Admin Only: Hard delete a product.
 * Maintains referential integrity by deleting linked cart_items and order_items in a transaction.
 */
export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const productId = parseInt(req.params.id, 10);
    if (isNaN(productId) || productId <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid product ID provided.',
      });
      return;
    }

    if (!isDbPlaceholder()) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Check product existence
        const checkRes = await client.query('SELECT id FROM products WHERE id = $1', [productId]);
        if (checkRes.rows.length === 0) {
          await client.query('ROLLBACK');
          res.status(404).json({
            success: false,
            message: 'Product not found.',
          });
          return;
        }

        // Delete associated records to maintain referential integrity
        await client.query('DELETE FROM cart_items WHERE product_id = $1', [productId]);
        await client.query('DELETE FROM order_items WHERE product_id = $1', [productId]);

        // Delete the product
        await client.query('DELETE FROM products WHERE id = $1', [productId]);

        await client.query('COMMIT');

        res.status(200).json({
          success: true,
          message: 'Product deleted successfully.',
        });
      } catch (err: any) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } else {
      // In-memory fallback
      const prodIndex = fallbackProducts.findIndex((p) => p.id === productId);
      if (prodIndex === -1) {
        res.status(404).json({
          success: false,
          message: 'Product not found.',
        });
        return;
      }

      fallbackProducts.splice(prodIndex, 1);

      res.status(200).json({
        success: true,
        message: 'Product deleted successfully.',
      });
    }
  } catch (error: any) {
    console.error('❌ Error deleting product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product. Internal server error.',
    });
  }
};
