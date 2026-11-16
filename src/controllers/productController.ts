import { Request, Response } from 'express';
import { pool } from '../config/db.ts';
import { Product, CreateProductDTO, UpdateProductDTO } from '../types/catalog.ts';
import { generateSlug } from './categoryController.ts';
import { uploadToCloudinary } from '../utils/cloudinary.ts';
import { notifyAdmin } from './notificationController.ts';
import { fallbackOrders } from './orderController.ts';
import { fallbackReviews } from './reviewController.ts';

// In-memory fallback products for offline development mode
export let fallbackProducts: Product[] = [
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
    rating: 0.0,
    reviews_count: 0,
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
    rating: 0.0,
    reviews_count: 0,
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
    rating: 0.0,
    reviews_count: 0,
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
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 5,
    name: 'Pastel Ripple Ceramic Pasta & Soup Bowls - Set of 4',
    slug: 'pastel-ripple-ceramic-pasta-soup-bowls-set-of-4',
    description: 'Wide-rimmed deep ceramic bowls ideal for creamy pastas, hearty noodle broths, and salads. Features hand-painted fluted ribbed exterior.',
    short_description: 'Wide-rimmed 4-piece ceramic bowl set with fluted ribbed exterior.',
    price: 2499,
    compare_price: 3499,
    category_id: 1,
    category_name: 'Dinner Sets',
    category_slug: 'dinner-sets',
    images: ['https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80'],
    material: 'Glazed Ceramic Porcelain',
    care_instructions: 'Dishwasher and microwave safe. Stain-resistant non-porous glaze.',
    stock_quantity: 45,
    is_bestseller: false,
    is_featured: false,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 6,
    name: 'Borosilicate Ribbed Glass Water Carafe 1.5L with Wood Stopper',
    slug: 'borosilicate-ribbed-glass-water-carafe-15l-wood-stopper',
    description: 'Heat and thermal-shock resistant fluted borosilicate pitcher with ergonomic pour spout and solid spherical beechwood ball stopper.',
    short_description: '1.5L fluted glass pitcher with natural spherical beechwood stopper.',
    price: 1899,
    compare_price: 2699,
    category_id: 2,
    category_name: 'Glassware & Mugs',
    category_slug: 'glassware-mugs',
    images: ['https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80'],
    material: 'High Borosilicate Glass & Beechwood',
    care_instructions: 'Glass jug is dishwasher safe. Wipe wooden ball stopper with dry cloth.',
    stock_quantity: 80,
    is_bestseller: true,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 7,
    name: 'Aesthetic Fluted Glass Tumbler Set with Reusable Straws - 4 Pcs',
    slug: 'aesthetic-fluted-glass-tumbler-set-with-reusable-straws-4-pcs',
    description: 'Vintage ribbed glassware cups designed for iced lattes, fresh juices, and signature mocktails. Includes 4 glass straws and cleaning brush.',
    short_description: 'Vintage ribbed glassware cups set with glass straws.',
    price: 1499,
    compare_price: 1999,
    category_id: 2,
    category_name: 'Glassware & Mugs',
    category_slug: 'glassware-mugs',
    images: ['https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80'],
    material: 'Lead-Free Soda-Lime Glass',
    care_instructions: 'Dishwasher safe. Safe for iced drinks and warm liquids up to 80°C.',
    stock_quantity: 90,
    is_bestseller: false,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 8,
    name: 'Granite Non-Stick Deep Casserole Pot with Tempered Glass Lid 28cm',
    slug: 'granite-non-stick-deep-casserole-pot-28cm',
    description: '5-layer stone-derived granite coating providing PFOA-free release with minimal cooking oil. Induction-ready stainless base for even heat distribution.',
    short_description: '28cm stone granite casserole pot with heat-tempered glass lid.',
    price: 4999,
    compare_price: 6999,
    category_id: 3,
    category_name: 'Cookware',
    category_slug: 'cookware',
    images: ['https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80'],
    material: 'Die-Cast Aluminum & Granite Coating',
    care_instructions: 'Use silicone or wooden utensils. Hand washing recommended.',
    stock_quantity: 35,
    is_bestseller: true,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 9,
    name: 'Luxury 24-Piece Golden Stainless Steel Cutlery Set with Gift Case',
    slug: 'luxury-24-piece-golden-cutlery-set-with-gift-case',
    description: 'Service for 6 including dinner knives, dinner forks, tablespoons, and dessert teaspoons with mirror electroplated gold finish and ergonomic tapered handles.',
    short_description: '24-piece mirror gold cutlery set in premium presentation case.',
    price: 4599,
    compare_price: 6499,
    category_id: 5,
    category_name: 'Cutlery & Utensils',
    category_slug: 'cutlery-utensils',
    images: ['https://images.unsplash.com/photo-1615865417491-9941019fbc00?auto=format&fit=crop&w=800&q=80'],
    material: '430 Food-Grade Stainless Steel & Gold Titanium Plating',
    care_instructions: 'Dishwasher safe. Avoid harsh abrasive scouring sponges.',
    stock_quantity: 55,
    is_bestseller: true,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 10,
    name: 'Silicone & Solid Acacia Wood Cooking Utensils Set - 8 Pcs',
    slug: 'silicone-solid-acacia-wood-cooking-utensils-set-8-pcs',
    description: 'Includes solid turner, slotted spatula, deep soup ladle, pasta server, and whisk with heat-resistant 230°C non-scratch silicone heads.',
    short_description: '8-piece non-scratch silicone cooking tools with acacia wood handles.',
    price: 2899,
    compare_price: 3999,
    category_id: 5,
    category_name: 'Cutlery & Utensils',
    category_slug: 'cutlery-utensils',
    images: ['https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80'],
    material: 'BPA-Free Silicone & Acacia Hardwood',
    care_instructions: 'Hand wash wooden handles to protect natural grain luster.',
    stock_quantity: 45,
    is_bestseller: true,
    is_featured: false,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 11,
    name: 'Matte Black Melamine XLarge Party Serving Platter Tray',
    slug: 'matte-black-melamine-xlarge-party-serving-platter-tray',
    description: 'Heavyweight matte black melamine banquet tray with deep raised spill-guard rim and anti-slip textured bottom. Ideal for kebabs, rice dishes, and appetizers.',
    short_description: 'Extra-large commercial grade banquet serving tray.',
    price: 1249,
    compare_price: 1549,
    category_id: 4,
    category_name: 'Serveware & Trays',
    category_slug: 'serveware-trays',
    images: ['https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80'],
    material: '100% Pure High-Density Melamine',
    care_instructions: 'Dishwasher safe. Heat resistant up to 120°C. Not for microwave use.',
    stock_quantity: 85,
    is_bestseller: false,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 12,
    name: 'Modern Geometric Gold Wire Centerpiece Fruit Bowl',
    slug: 'modern-geometric-gold-wire-centerpiece-fruit-bowl',
    description: 'Architectural faceted wire basket with gleaming electroplated brass-gold finish. Ventilated open structure allows fruit to ripen evenly while beautifying dining tables.',
    short_description: 'Geometric faceted gold wire fruit centerpiece for modern tables.',
    price: 1299,
    compare_price: 1699,
    category_id: 4,
    category_name: 'Serveware & Trays',
    category_slug: 'serveware-trays',
    images: ['https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80'],
    material: 'Electroplated Carbon Steel Wire',
    care_instructions: 'Wipe with soft microfiber cloth to prevent watermarks.',
    stock_quantity: 70,
    is_bestseller: true,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 13,
    name: 'Royal British Bone China 15-Piece Floral Afternoon Tea Set',
    slug: 'royal-british-bone-china-15-piece-tea-set',
    description: 'Complete high tea presentation consisting of 1 teapot with infuser, 6 tea cup and saucer duos, sugar creamer, and milk pot with floral motif and 24K gold gilding.',
    short_description: '15-piece royal tea service with gold filigree and delicate florals.',
    price: 12500,
    compare_price: 15999,
    category_id: 6,
    category_name: 'Tea & Coffee Sets',
    category_slug: 'tea-coffee-sets',
    images: ['https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=800&q=80'],
    material: 'Fine Bone China with 24K Gold Trim',
    care_instructions: 'Hand wash with sponge. Do not use in microwave.',
    stock_quantity: 20,
    is_bestseller: true,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 14,
    name: 'Airtight Borosilicate Glass Food Storage Containers - Set of 4',
    slug: 'airtight-borosilicate-glass-food-storage-containers-set-of-4',
    description: 'Leakproof snap-lock lids with silicone sealing rings. High thermal shock resistance from freezer -20°C to oven 400°C without lids.',
    short_description: '4-piece leakproof borosilicate glass containers for meal prep.',
    price: 2999,
    compare_price: 3999,
    category_id: 7,
    category_name: 'Food Storage',
    category_slug: 'food-storage',
    images: ['https://images.unsplash.com/photo-1584346133934-a3afd2a33c4c?auto=format&fit=crop&w=800&q=80'],
    material: 'Borosilicate Glass & BPA-Free Lids',
    care_instructions: 'Glass is oven, microwave, and dishwasher safe.',
    stock_quantity: 60,
    is_bestseller: true,
    is_featured: false,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 15,
    name: 'Multi-Tier Heavy Duty Countertop Dish Drying Rack',
    slug: 'multi-tier-heavy-duty-countertop-dish-drying-rack',
    description: 'Black anti-rust carbon steel double layer draining rack with utensil holder, cutting board mount, and 360-degree swivel spout drainage tray.',
    short_description: 'Double-tier rust-proof dish drying rack with automatic drainage.',
    price: 3499,
    compare_price: 4999,
    category_id: 8,
    category_name: 'Kitchen Storage & Org',
    category_slug: 'kitchen-storage-org',
    images: ['https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80'],
    material: 'Stainless Carbon Steel with Nano Coating',
    care_instructions: 'Rinse with clean water and wipe dry weekly.',
    stock_quantity: 50,
    is_bestseller: false,
    is_featured: true,
    rating: 0.0,
    reviews_count: 0,
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

let nextProductId = 16;

const isDbPlaceholder = (): boolean => {
  const url = process.env.DATABASE_URL;
  return !url || url.includes('YOUR_RESETTED_PASSWORD');
};

export const formatProductRow = (p: any) => {
  if (!p) return p;
  let highlights: string[] = [];
  if (Array.isArray(p.key_highlights)) {
    highlights = p.key_highlights;
  } else if (typeof p.key_highlights === 'string' && p.key_highlights.trim() !== '') {
    try {
      const parsed = JSON.parse(p.key_highlights);
      if (Array.isArray(parsed)) highlights = parsed;
      else highlights = [p.key_highlights.trim()];
    } catch {
      highlights = [p.key_highlights.trim()];
    }
  }

  // Calculate real delivered & paid sold count
  let dynamicSoldCount = p.sold_count !== undefined ? Number(p.sold_count) : 0;
  if (Array.isArray(fallbackOrders)) {
    const memDelivered = fallbackOrders
      .filter(
        (o) =>
          (o.status || '').toLowerCase() === 'delivered' &&
          (o.payment_status || '').toLowerCase() === 'paid'
      )
      .reduce((sum, o) => {
        const match = (o.items || []).filter(
          (it: any) => Number(it.product_id) === Number(p.id) || String(it.product_id) === String(p.id)
        );
        return sum + match.reduce((s, it: any) => s + Number(it.quantity || 1), 0);
      }, 0);
    dynamicSoldCount = Math.max(dynamicSoldCount, memDelivered);
  }

  // Calculate real approved reviews and rating
  let dynamicReviewsCount = p.reviews_count !== undefined ? Number(p.reviews_count) : 0;
  let dynamicRating = p.rating !== undefined ? Number(p.rating) : 0.0;
  if (Array.isArray(fallbackReviews)) {
    const approvedReviews = fallbackReviews.filter(
      (r) => (Number(r.product_id) === Number(p.id) || String(r.product_id) === String(p.id)) && r.is_approved
    );
    if (approvedReviews.length > 0) {
      dynamicReviewsCount = approvedReviews.length;
      dynamicRating = Math.round((approvedReviews.reduce((sum, r) => sum + r.rating, 0) / dynamicReviewsCount) * 10) / 10;
    } else if (p.reviews_count === undefined || Number(p.reviews_count) === 0) {
      dynamicReviewsCount = 0;
      dynamicRating = 0.0;
    }
  }

  return {
    ...p,
    key_highlights: highlights,
    brand: p.brand || 'SM Crockery',
    origin: p.origin || 'Imported',
    dishwasher_safe: p.dishwasher_safe !== undefined ? Boolean(p.dishwasher_safe) : true,
    microwave_safe: p.microwave_safe !== undefined ? Boolean(p.microwave_safe) : true,
    care_instructions: p.care_instructions || '',
    short_description: p.short_description || p.description || '',
    sold_count: dynamicSoldCount,
    rating: dynamicRating,
    reviews_count: dynamicReviewsCount,
  };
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
      // Auto-ensure columns exist in products table
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS short_description TEXT;').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count INTEGER DEFAULT 0;').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN DEFAULT false;').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS brand VARCHAR(150) DEFAULT \'SM Crockery\';').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS origin VARCHAR(150) DEFAULT \'Imported\';').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS dishwasher_safe BOOLEAN DEFAULT true;').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS microwave_safe BOOLEAN DEFAULT true;').catch(() => {});
      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS care_instructions TEXT;').catch(() => {});
      await pool.query(`
        DO $$ 
        BEGIN 
          IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='key_highlights') THEN
            ALTER TABLE products ADD COLUMN key_highlights jsonb DEFAULT '[]'::jsonb;
          ELSIF (SELECT data_type FROM information_schema.columns WHERE table_name='products' AND column_name='key_highlights') = 'ARRAY' THEN
            ALTER TABLE products ALTER COLUMN key_highlights TYPE jsonb USING to_jsonb(key_highlights);
          END IF;
        END $$;
      `).catch(() => {});

      // Use INNER JOIN if filtering by categoryId to ensure valid category, else LEFT JOIN
      const hasCategoryFilter = Boolean(categoryId && !isNaN(parseInt(categoryId as string, 10)));
      const joinType = hasCategoryFilter ? 'INNER JOIN' : 'LEFT JOIN';

      const conditions: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      // Active filter: default to active products unless explicitly requested
      if (includeInactive !== 'true') {
        conditions.push(`COALESCE(p.is_active, true) = true`);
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

      // Search query using ILIKE across name, slug, material, short_description, description, category name, and ID
      if (q && typeof q === 'string' && q.trim() !== '') {
        const trimmedQ = q.trim();
        const searchPattern = `%${trimmedQ}%`;
        const patIdx = paramIndex++;
        const exactIdx = paramIndex++;
        conditions.push(
          `(p.name ILIKE $${patIdx} OR p.slug ILIKE $${patIdx} OR COALESCE(p.material, '') ILIKE $${patIdx} OR COALESCE(p.description, '') ILIKE $${patIdx} OR COALESCE(p.short_description, '') ILIKE $${patIdx} OR COALESCE(c.name, '') ILIKE $${patIdx} OR p.id::text = $${exactIdx})`
        );
        values.push(searchPattern, trimmedQ);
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
      const countResult = await pool.query(countQuery, values).catch(() => ({ rows: [{ total: 0 }] }));
      const totalProducts = parseInt(countResult.rows[0]?.total || '0', 10);
      const totalPages = Math.max(1, Math.ceil(totalProducts / limit));

      // Fetch paginated products with real approved reviews & delivered sold count
      const productsQuery = `
        SELECT p.id, p.name, p.slug, p.description, COALESCE(p.short_description, p.description) AS short_description,
               p.price, p.compare_price, p.category_id, p.images,
               p.material, p.care_instructions, p.stock_quantity,
               COALESCE(p.is_bestseller, false) AS is_bestseller,
               COALESCE(p.is_featured, false) AS is_featured,
               COALESCE(rev_agg.avg_rating, 0.0)::float AS rating,
               COALESCE(rev_agg.rev_count, 0)::int AS reviews_count,
               GREATEST(COALESCE(p.sold_count, 0), COALESCE(sold_agg.total_sold, 0))::int AS sold_count,
               COALESCE(p.is_active, true) AS is_active,
               COALESCE(p.brand, 'SM Crockery') AS brand,
               COALESCE(p.origin, 'Imported') AS origin,
               COALESCE(p.dishwasher_safe, true) AS dishwasher_safe,
               COALESCE(p.microwave_safe, true) AS microwave_safe,
               p.key_highlights,
               p.created_at, p.updated_at,
               c.name AS category_name, c.slug AS category_slug
        FROM products p
        ${joinType} categories c ON p.category_id = c.id
        LEFT JOIN (
          SELECT product_id, ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*)::int AS rev_count
          FROM public.reviews
          WHERE is_approved = true
          GROUP BY product_id
        ) rev_agg ON rev_agg.product_id = p.id
        LEFT JOIN (
          SELECT oi.product_id, SUM(oi.quantity)::int AS total_sold
          FROM order_items oi
          JOIN orders o ON oi.order_id = o.id
          WHERE LOWER(o.status) = 'delivered' AND LOWER(o.payment_status) = 'paid'
          GROUP BY oi.product_id
        ) sold_agg ON sold_agg.product_id = p.id
        ${whereClause}
        ${orderClause}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;
      const queryValues = [...values, limit, offset];

      let productsResult;
      try {
        productsResult = await pool.query(productsQuery, queryValues);
      } catch (colErr: any) {
        console.warn('Retrying products query with safe fallback schema:', colErr.message);
        await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS short_description TEXT;').catch(() => {});
        const safeQuery = `
          SELECT p.id, p.name, p.slug, p.description, p.description AS short_description,
                 p.price, p.compare_price, p.category_id, p.images,
                 p.material, p.care_instructions, p.stock_quantity,
                 p.created_at, p.updated_at,
                 c.name AS category_name, c.slug AS category_slug
          FROM products p
          ${joinType} categories c ON p.category_id = c.id
          ${whereClause}
          ORDER BY p.id DESC
          LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
        `;
        productsResult = await pool.query(safeQuery, queryValues);
      }

      res.status(200).json({
        success: true,
        data: {
          products: productsResult.rows.map(formatProductRow),
          totalProducts,
          totalPages,
          currentPage: page,
          limit,
        },
      });
      return;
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
            (p.slug && p.slug.toLowerCase().includes(queryTerm)) ||
            (p.material && p.material.toLowerCase().includes(queryTerm)) ||
            (p.description && p.description.toLowerCase().includes(queryTerm)) ||
            (p.short_description && p.short_description.toLowerCase().includes(queryTerm)) ||
            (p.category_name && p.category_name.toLowerCase().includes(queryTerm)) ||
            String(p.id) === queryTerm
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
          products: paginated.map(formatProductRow),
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

      await pool.query('ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count INTEGER DEFAULT 0;').catch(() => {});

      if (isNumeric) {
        query = `
          SELECT p.id, p.name, p.slug, p.description, COALESCE(p.short_description, p.description) AS short_description,
                 p.price, p.compare_price, p.category_id, p.images,
                 p.material, p.care_instructions, p.stock_quantity,
                 COALESCE(p.is_bestseller, false) AS is_bestseller,
                 COALESCE(p.is_featured, false) AS is_featured,
                 COALESCE(rev_agg.avg_rating, 0.0)::float AS rating,
                 COALESCE(rev_agg.rev_count, 0)::int AS reviews_count,
                 GREATEST(COALESCE(p.sold_count, 0), COALESCE(sold_agg.total_sold, 0))::int AS sold_count,
                 COALESCE(p.is_active, true) AS is_active,
                 COALESCE(p.brand, 'SM Crockery') AS brand,
                 COALESCE(p.origin, 'Imported') AS origin,
                 COALESCE(p.dishwasher_safe, true) AS dishwasher_safe,
                 COALESCE(p.microwave_safe, true) AS microwave_safe,
                 p.key_highlights,
                 p.created_at, p.updated_at,
                 c.name AS category_name, c.slug AS category_slug
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN (
            SELECT product_id, ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*)::int AS rev_count
            FROM public.reviews
            WHERE is_approved = true
            GROUP BY product_id
          ) rev_agg ON rev_agg.product_id = p.id
          LEFT JOIN (
            SELECT oi.product_id, SUM(oi.quantity)::int AS total_sold
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            WHERE LOWER(o.status) = 'delivered' AND LOWER(o.payment_status) = 'paid'
            GROUP BY oi.product_id
          ) sold_agg ON sold_agg.product_id = p.id
          WHERE (p.id = $1 OR p.slug = $2) AND COALESCE(p.is_active, true) = true
        `;
        params = [parseInt(trimmedParam, 10), trimmedParam];
      } else {
        query = `
          SELECT p.id, p.name, p.slug, p.description, COALESCE(p.short_description, p.description) AS short_description,
                 p.price, p.compare_price, p.category_id, p.images,
                 p.material, p.care_instructions, p.stock_quantity,
                 COALESCE(p.is_bestseller, false) AS is_bestseller,
                 COALESCE(p.is_featured, false) AS is_featured,
                 COALESCE(rev_agg.avg_rating, 0.0)::float AS rating,
                 COALESCE(rev_agg.rev_count, 0)::int AS reviews_count,
                 GREATEST(COALESCE(p.sold_count, 0), COALESCE(sold_agg.total_sold, 0))::int AS sold_count,
                 COALESCE(p.is_active, true) AS is_active,
                 COALESCE(p.brand, 'SM Crockery') AS brand,
                 COALESCE(p.origin, 'Imported') AS origin,
                 COALESCE(p.dishwasher_safe, true) AS dishwasher_safe,
                 COALESCE(p.microwave_safe, true) AS microwave_safe,
                 p.key_highlights,
                 p.created_at, p.updated_at,
                 c.name AS category_name, c.slug AS category_slug
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          LEFT JOIN (
            SELECT product_id, ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*)::int AS rev_count
            FROM public.reviews
            WHERE is_approved = true
            GROUP BY product_id
          ) rev_agg ON rev_agg.product_id = p.id
          LEFT JOIN (
            SELECT oi.product_id, SUM(oi.quantity)::int AS total_sold
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.id
            WHERE LOWER(o.status) = 'delivered' AND LOWER(o.payment_status) = 'paid'
            GROUP BY oi.product_id
          ) sold_agg ON sold_agg.product_id = p.id
          WHERE p.slug = $1 AND COALESCE(p.is_active, true) = true
        `;
        params = [trimmedParam];
      }

      let result;
      try {
        result = await pool.query(query, params);
      } catch (err: any) {
        console.warn('Retrying getProductById with fallback schema:', err.message);
        const safeQuery = `
          SELECT p.id, p.name, p.slug, p.description, p.description AS short_description,
                 p.price, p.compare_price, p.category_id, p.images,
                 p.material, p.care_instructions, p.stock_quantity,
                 p.created_at, p.updated_at,
                 c.name AS category_name, c.slug AS category_slug
          FROM products p
          LEFT JOIN categories c ON p.category_id = c.id
          WHERE ${isNumeric ? '(p.id = $1 OR p.slug = $2)' : 'p.slug = $1'}
        `;
        result = await pool.query(safeQuery, params);
      }

      if (result.rows.length === 0) {
        res.status(404).json({
          success: false,
          message: 'Product not found or is currently inactive.',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: formatProductRow(result.rows[0]),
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
        data: formatProductRow(product),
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
      brand,
      origin,
      dishwasher_safe,
      microwave_safe,
      key_highlights,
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

    // Process file uploads via Cloudinary into folder 'sm-crockery/products'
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

    const rawImages = [...uploadedImageUrls, ...bodyImages];
    // Automatically convert any base64 data URLs to hosted Cloudinary URLs in sm-crockery/products folder
    const validImages: string[] = [];
    for (const img of rawImages) {
      if (typeof img === 'string' && img.startsWith('data:image/')) {
        const cloudUrl = await uploadToCloudinary(img, 'sm-crockery/products');
        validImages.push(cloudUrl);
      } else if (typeof img === 'string' && img.trim() !== '') {
        validImages.push(img.trim());
      }
    }

    // Parse Key Highlights
    let parsedHighlights: string[] = [];
    if (Array.isArray(key_highlights)) {
      parsedHighlights = key_highlights.filter((h: any) => typeof h === 'string' && h.trim() !== '');
    } else if (typeof key_highlights === 'string' && key_highlights.trim() !== '') {
      try {
        const p = JSON.parse(key_highlights);
        if (Array.isArray(p)) parsedHighlights = p.filter((h: any) => typeof h === 'string' && h.trim() !== '');
        else parsedHighlights = [key_highlights.trim()];
      } catch {
        parsedHighlights = [key_highlights.trim()];
      }
    }

    const trimmedName = name.trim();
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    let finalSlug = slug && slug.trim() !== ''
      ? generateSlug(slug)
      : `${generateSlug(trimmedName)}-${randomSuffix}`;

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
        finalSlug = `${finalSlug}-${Math.random().toString(36).substring(2, 6)}`;
      }

      const insertQuery = `
        INSERT INTO products (
          name, slug, description, short_description, price, compare_price,
          category_id, images, stock_quantity, is_bestseller, is_featured,
          is_active, material, care_instructions, brand, origin,
          dishwasher_safe, microwave_safe, key_highlights
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18,
          COALESCE(($19::text)::jsonb, '[]'::jsonb)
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
        brand || 'SM Crockery',
        origin || 'Imported',
        dishwasher_safe !== undefined ? Boolean(dishwasher_safe) : true,
        microwave_safe !== undefined ? Boolean(microwave_safe) : true,
        parsedHighlights.length > 0 ? JSON.stringify(parsedHighlights) : '[]',
      ]);

      const createdProduct = insertResult.rows[0];

      if (parsedStock <= 0) {
        notifyAdmin(
          'out_of_stock',
          'Out of Stock Alert',
          `Product "${trimmedName}" has zero stock (out of stock).`,
          null,
          { link: `/admin/products?highlight=${createdProduct.id}` }
        ).catch(() => {});
      } else if (parsedStock <= 3) {
        notifyAdmin(
          'low_stock',
          'Low Stock Alert',
          `Product "${trimmedName}" has low inventory (${parsedStock} units remaining).`,
          null,
          { link: `/admin/products?highlight=${createdProduct.id}` }
        ).catch(() => {});
      }

      res.status(201).json({
        success: true,
        message: 'Product created successfully.',
        data: formatProductRow(createdProduct),
      });
    } else {
      const randomId = Math.floor(10000 + Math.random() * 90000);
      const uniqueId = fallbackProducts.some((p) => p.id === randomId)
        ? Math.floor(100000 + Math.random() * 900000)
        : randomId;

      if (parsedStock <= 0) {
        notifyAdmin(
          'out_of_stock',
          'Out of Stock Alert',
          `Product "${trimmedName}" has zero stock (out of stock).`,
          null,
          { link: `/admin/products?highlight=${uniqueId}` }
        ).catch(() => {});
      } else if (parsedStock <= 3) {
        notifyAdmin(
          'low_stock',
          'Low Stock Alert',
          `Product "${trimmedName}" has low inventory (${parsedStock} units remaining).`,
          null,
          { link: `/admin/products?highlight=${uniqueId}` }
        ).catch(() => {});
      }

      const newProduct: any = {
        id: uniqueId,
        name: trimmedName,
        slug: finalSlug,
        description: description || null,
        short_description: short_description || null,
        brand: brand || 'SM Crockery',
        origin: origin || 'Imported',
        dishwasher_safe: dishwasher_safe !== undefined ? Boolean(dishwasher_safe) : true,
        microwave_safe: microwave_safe !== undefined ? Boolean(microwave_safe) : true,
        key_highlights: parsedHighlights,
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
      brand,
      origin,
      dishwasher_safe,
      microwave_safe,
      key_highlights,
    }: any = req.body;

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

    // Process images: if any image in images is base64, convert via Cloudinary
    let updatedImages: string[] | undefined = undefined;
    if (images !== undefined && Array.isArray(images)) {
      const processed: string[] = [];
      for (const img of images) {
        if (typeof img === 'string' && img.startsWith('data:image/')) {
          const cloudUrl = await uploadToCloudinary(img, 'sm-crockery/products');
          processed.push(cloudUrl);
        } else if (typeof img === 'string' && img.trim() !== '') {
          processed.push(img.trim());
        }
      }
      updatedImages = processed;
    }

    // Parse Key Highlights
    let parsedHighlights: string[] | undefined = undefined;
    if (key_highlights !== undefined) {
      if (Array.isArray(key_highlights)) {
        parsedHighlights = key_highlights.filter((h: any) => typeof h === 'string' && h.trim() !== '');
      } else if (typeof key_highlights === 'string') {
        try {
          const p = JSON.parse(key_highlights);
          if (Array.isArray(p)) parsedHighlights = p.filter((h: any) => typeof h === 'string' && h.trim() !== '');
          else parsedHighlights = [key_highlights.trim()];
        } catch {
          parsedHighlights = [key_highlights.trim()];
        }
      }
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
      } else if (name !== undefined && name.trim() !== '' && name.trim() !== current.name && slug === undefined) {
        finalSlug = `${generateSlug(name)}-${Math.random().toString(36).substring(2, 6)}`;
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
      const finalImagesToSave = updatedImages !== undefined ? updatedImages : current.images;

      const updateQuery = `
        UPDATE products
        SET name = COALESCE($1::text, name),
            slug = COALESCE($2::text, slug),
            description = COALESCE($3::text, description),
            short_description = COALESCE($4::text, short_description),
            price = COALESCE($5::numeric, price),
            compare_price = $6::numeric,
            category_id = COALESCE($7::int, category_id),
            images = COALESCE($8::text[], images),
            stock_quantity = COALESCE($9::int, stock_quantity),
            is_bestseller = COALESCE($10::boolean, is_bestseller),
            is_featured = COALESCE($11::boolean, is_featured),
            is_active = COALESCE($12::boolean, is_active),
            material = COALESCE($13::text, material),
            care_instructions = COALESCE($14::text, care_instructions),
            brand = COALESCE($15::text, brand),
            origin = COALESCE($16::text, origin),
            dishwasher_safe = COALESCE($17::boolean, dishwasher_safe),
            microwave_safe = COALESCE($18::boolean, microwave_safe),
            key_highlights = COALESCE(($19::text)::jsonb, key_highlights),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $20::int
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
        finalImagesToSave,
        stock_quantity !== undefined ? stock_quantity : null,
        is_bestseller !== undefined ? Boolean(is_bestseller) : null,
        is_featured !== undefined ? Boolean(is_featured) : null,
        is_active !== undefined ? Boolean(is_active) : null,
        material !== undefined ? material : null,
        care_instructions !== undefined ? care_instructions : null,
        brand !== undefined ? brand : null,
        origin !== undefined ? origin : null,
        dishwasher_safe !== undefined ? Boolean(dishwasher_safe) : null,
        microwave_safe !== undefined ? Boolean(microwave_safe) : null,
        parsedHighlights !== undefined ? JSON.stringify(parsedHighlights) : null,
        productId,
      ];

      const updateResult = await pool.query(updateQuery, updateValues);
      const updatedDbProduct = updateResult.rows[0];

      if (stock_quantity !== undefined) {
        const effectiveStock = Number(stock_quantity);
        const prodTitle = (name || current.name || '').trim();
        if (effectiveStock <= 0) {
          notifyAdmin(
            'out_of_stock',
            'Out of Stock Alert',
            `You are out of stock — Product "${prodTitle}" has 0 units left.`,
            null,
            { link: `/admin/products?highlight=${productId}` }
          ).catch(() => {});
        } else if (effectiveStock <= 3) {
          notifyAdmin(
            'low_stock',
            'Low Stock Alert',
            `Product "${prodTitle}" inventory has dropped to ${effectiveStock} units.`,
            null,
            { link: `/admin/products?highlight=${productId}` }
          ).catch(() => {});
        }
      }

      res.status(200).json({
        success: true,
        message: 'Product updated successfully.',
        data: formatProductRow(updatedDbProduct),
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
      } else if (name !== undefined && name.trim() !== '' && name.trim() !== current.name && slug === undefined) {
        finalSlug = `${generateSlug(name)}-${Math.random().toString(36).substring(2, 6)}`;
      }

      if (stock_quantity !== undefined) {
        const effectiveStock = Number(stock_quantity);
        const prodTitle = (name || current.name || '').trim();
        if (effectiveStock <= 0) {
          notifyAdmin(
            'out_of_stock',
            'Out of Stock Alert',
            `You are out of stock — Product "${prodTitle}" has 0 units left.`,
            null,
            { link: `/admin/products?highlight=${productId}` }
          ).catch(() => {});
        } else if (effectiveStock <= 3) {
          notifyAdmin(
            'low_stock',
            'Low Stock Alert',
            `Product "${prodTitle}" inventory has dropped to ${effectiveStock} units.`,
            null,
            { link: `/admin/products?highlight=${productId}` }
          ).catch(() => {});
        }
      }

      const updatedProduct: any = {
        ...current,
        name: name !== undefined ? name.trim() : current.name,
        slug: finalSlug,
        description: description !== undefined ? description : current.description,
        short_description: short_description !== undefined ? short_description : current.short_description,
        brand: brand !== undefined ? brand : (current as any).brand || 'SM Crockery',
        origin: origin !== undefined ? origin : (current as any).origin || 'Imported',
        dishwasher_safe: dishwasher_safe !== undefined ? Boolean(dishwasher_safe) : (current as any).dishwasher_safe !== false,
        microwave_safe: microwave_safe !== undefined ? Boolean(microwave_safe) : (current as any).microwave_safe !== false,
        key_highlights: parsedHighlights !== undefined ? parsedHighlights : (current as any).key_highlights || [],
        price: price !== undefined ? price : current.price,
        compare_price: compare_price !== undefined ? compare_price : current.compare_price,
        category_id: category_id !== undefined ? category_id : current.category_id,
        images: updatedImages !== undefined ? updatedImages : current.images,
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
        data: formatProductRow(updatedProduct),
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
 * GET /api/products/:id/stats
 * Public: Fetch real sales count and real rating for a product.
 * Sales count condition: Only orders where status = 'delivered' AND payment_status = 'Paid'.
 */
export const getProductStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const isNumeric = /^\d+$/.test(id);
    const productId = isNumeric ? parseInt(id, 10) : 0;

    let soldCount = 0;
    let reviewsCount = 0;
    let averageRating = 0;

    if (!isDbPlaceholder()) {
      // 1. Calculate sold items strictly from delivered & paid orders (plus persisted sold_count)
      const soldRes = await pool.query(
        `SELECT GREATEST(
                  COALESCE((SELECT sold_count FROM products WHERE id = $1), 0),
                  COALESCE(SUM(oi.quantity), 0)
                )::int AS total_sold
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE oi.product_id = $1
           AND LOWER(o.status) = 'delivered'
           AND LOWER(o.payment_status) = 'paid'`,
        [productId]
      ).catch(() => ({ rows: [{ total_sold: 0 }] }));

      soldCount = soldRes.rows[0]?.total_sold || 0;

      // 2. Fetch approved reviews count and average rating
      const reviewRes = await pool.query(
        `SELECT COUNT(*)::int AS count, COALESCE(ROUND(AVG(rating)::numeric, 1), 0.0)::float AS avg_rating
         FROM public.reviews
         WHERE product_id = $1 AND is_approved = true`,
        [productId]
      ).catch(() => ({ rows: [{ count: 0, avg_rating: 0 }] }));

      reviewsCount = reviewRes.rows[0]?.count || 0;
      averageRating = reviewRes.rows[0]?.avg_rating || 0;
    } else {
      // In-memory fallback
      const deliveredSold = fallbackOrders
        .filter(
          (o) =>
            (o.status || '').toLowerCase() === 'delivered' &&
            (o.payment_status || '').toLowerCase() === 'paid'
        )
        .reduce((sum, o) => {
          const match = (o.items || []).filter(
            (it: any) => Number(it.product_id) === productId || String(it.product_id) === String(id)
          );
          return sum + match.reduce((s, it: any) => s + Number(it.quantity || 1), 0);
        }, 0);
      const memProduct = fallbackProducts.find((p) => p.id === productId || String(p.id) === String(id));
      soldCount = Math.max(Number((memProduct as any)?.sold_count || 0), deliveredSold);

      const approvedReviews = fallbackReviews.filter(
        (r) => (r.product_id === productId || String(r.product_id) === String(id)) && r.is_approved
      );
      reviewsCount = approvedReviews.length;
      averageRating =
        reviewsCount > 0
          ? Math.round((approvedReviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount) * 10) / 10
          : 0;
    }

    res.status(200).json({
      success: true,
      data: {
        soldCount,
        reviewsCount,
        totalReviews: reviewsCount,
        averageRating,
      },
    });
  } catch (error: any) {
    console.error('❌ Error in getProductStats:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve product stats.' });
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
