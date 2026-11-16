import bcrypt from 'bcryptjs';
import { pool } from '../config/db.ts';

// Helper slug generator
const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
};

export async function seedDatabase() {
  const client = await pool.connect();
  const isFresh = process.argv.includes('--fresh') || process.argv.includes('-f');

  try {
    console.log('🚀 Starting SF Crockery Database Migration & Seeding...\n');

    await client.query('BEGIN');

    // 1. Ensure all tables exist and are adapted for Crockery
    console.log('📦 Step 1: Verifying & adapting database tables for Crockery...');

    await client.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        image_url TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        compare_price DECIMAL(10, 2),
        category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        images TEXT[] DEFAULT '{}',
        material VARCHAR(100),
        care_instructions TEXT,
        stock_quantity INTEGER DEFAULT 0,
        is_bestseller BOOLEAN DEFAULT false,
        is_featured BOOLEAN DEFAULT false,
        rating DECIMAL(2, 1) DEFAULT 0.0,
        reviews_count INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Adapt products table: drop beauty columns if they exist
      DROP TABLE IF EXISTS product_targets CASCADE;
      ALTER TABLE products DROP COLUMN IF EXISTS ingredients;
      ALTER TABLE products DROP COLUMN IF EXISTS how_to_use;
      ALTER TABLE products DROP COLUMN IF EXISTS benefits;
      ALTER TABLE products DROP COLUMN IF EXISTS concern;

      -- Add crockery specific columns
      ALTER TABLE products ADD COLUMN IF NOT EXISTS material VARCHAR(100);
      ALTER TABLE products ADD COLUMN IF NOT EXISTS care_instructions TEXT;

      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'customer',
        phone VARCHAR(50),
        address TEXT,
        city VARCHAR(100),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        order_number VARCHAR(100) UNIQUE NOT NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        status VARCHAR(50) DEFAULT 'Processing',
        total_amount DECIMAL(10, 2) NOT NULL,
        shipping_fee DECIMAL(10, 2) DEFAULT 0.00,
        shipping_address JSONB NOT NULL,
        payment_method VARCHAR(100) DEFAULT 'Cash on Delivery',
        payment_status VARCHAR(50) DEFAULT 'Pending',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        price DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cart_items (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL DEFAULT 1,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, product_id)
      );
    `);

    // 2. Clear existing test data if --fresh flag is passed
    if (isFresh) {
      console.log('🧹 Fresh flag detected: Clearing existing records...');
      await client.query('TRUNCATE cart_items, order_items, orders, products, categories, users RESTART IDENTITY CASCADE');
      console.log('   All tables cleared.');
    }

    // 3. Seed Categories
    console.log('📁 Step 2: Seeding Crockery Categories...');
    const categoryData = [
      {
        name: 'Dinner Sets',
        description: 'Luxury porcelain, bone china, and everyday stoneware dinner sets designed for royal dining presentations.',
        image_url: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Glassware & Mugs',
        description: 'Heat-resistant borosilicate carafes, drinking tumblers, crystal goblets, and luxury ceramic coffee mugs.',
        image_url: 'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Cookware',
        description: 'Multi-ply stainless steel pots, die-cast non-stick pans, marble-coated woks, and pressure cookers.',
        image_url: 'https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Kitchen Tools & Gadgets',
        description: 'Chef knives, stainless steel cutlery sets, golden ice tongs, measuring scoops, and silicone ladles.',
        image_url: 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Food Storage Containers',
        description: 'Airtight dry food dispensers, stackable crisper boxes, vacuum seal spice jars, and wooden egg trays.',
        image_url: 'https://images.unsplash.com/photo-1605371924599-2d0365da1ae0?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Serving & Dining Ware',
        description: 'Melamine banquet platters, golden stainless serving plates, acacia wooden boards, and salad bowls.',
        image_url: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80',
      },
    ];

    const categoryMap = new Map<string, number>();

    for (const cat of categoryData) {
      const slug = slugify(cat.name);
      const res = await client.query(
        `INSERT INTO categories (name, slug, description, image_url)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (slug) DO UPDATE
         SET name = EXCLUDED.name, description = EXCLUDED.description, image_url = EXCLUDED.image_url
         RETURNING id`,
        [cat.name, slug, cat.description, cat.image_url]
      );
      categoryMap.set(cat.name, res.rows[0].id);
    }
    console.log(`   ✅ Seeded ${categoryMap.size} categories.`);

    // 4. Seed Products
    console.log('🍽️ Step 3: Seeding Realistic Crockery Products...');
    const productsData = [
      // Dinner Sets
      {
        name: 'Royal Imperial Porcelain Dinner Set - 72 Pieces',
        category: 'Dinner Sets',
        price: 15999.00,
        compare_price: 21999.00,
        description: 'Grand 72-piece luxury banquet set crafted with fine bone china and 24K electroplated gold rims. Includes dinner plates, soup bowls, curry dishes, oval platters, salt shakers, and tea service.',
        material: 'Fine Bone China & 24K Gold Glaze',
        care_instructions: 'Hand wash recommended with mild detergent. Not microwave safe due to metallic gold rim.',
        stock_quantity: 25,
        is_bestseller: true,
        is_featured: true,
        rating: 4.9,
        reviews_count: 58,
        images: [
          'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80',
          'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Matte Nordic Ceramic Dinner Plate Set - 6 Pieces',
        category: 'Dinner Sets',
        price: 3499.00,
        compare_price: 4999.00,
        description: 'Minimalist Scandinavian ceramic dinner plates finished in organic earth glaze with raised tactile rim. Heat and chip resistant for everyday dining.',
        material: 'Stoneware Ceramic',
        care_instructions: 'Dishwasher, microwave, and oven safe up to 220°C.',
        stock_quantity: 60,
        is_bestseller: true,
        is_featured: true,
        rating: 4.8,
        reviews_count: 84,
        images: [
          'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Pastel Ripple Ceramic Pasta & Soup Bowls - Set of 4',
        category: 'Dinner Sets',
        price: 2499.00,
        compare_price: 3499.00,
        description: 'Wide-rimmed deep ceramic bowls ideal for creamy pastas, hearty noodle broths, and salads. Features hand-painted fluted ribbed exterior.',
        material: 'Glazed Ceramic Porcelain',
        care_instructions: 'Dishwasher and microwave safe. Stain-resistant non-porous glaze.',
        stock_quantity: 45,
        is_bestseller: false,
        is_featured: false,
        rating: 4.7,
        reviews_count: 32,
        images: [
          'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80'
        ],
      },

      // Glassware & Mugs
      {
        name: 'Borosilicate Ribbed Glass Water Carafe 1.5L with Wood Stopper',
        category: 'Glassware & Mugs',
        price: 1899.00,
        compare_price: 2699.00,
        description: 'Heat and thermal-shock resistant fluted borosilicate pitcher with ergonomic pour spout and solid spherical beechwood ball stopper.',
        material: 'High Borosilicate Glass & Beechwood',
        care_instructions: 'Glass jug is dishwasher safe. Wipe wooden ball stopper with dry cloth.',
        stock_quantity: 80,
        is_bestseller: true,
        is_featured: true,
        rating: 4.9,
        reviews_count: 95,
        images: [
          'https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Aesthetic Fluted Glass Tumbler Set with Reusable Straws - 4 Pcs',
        category: 'Glassware & Mugs',
        price: 1499.00,
        compare_price: 1999.00,
        description: 'Vintage ribbed glassware cups designed for iced lattes, fresh juices, and signature mocktails. Includes 4 glass straws and cleaning brush.',
        material: 'Lead-Free Soda-Lime Glass',
        care_instructions: 'Dishwasher safe. Safe for iced drinks and warm liquids up to 80°C.',
        stock_quantity: 90,
        is_bestseller: false,
        is_featured: true,
        rating: 4.6,
        reviews_count: 41,
        images: [
          'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Handcrafted Reactive Glaze Artisan Coffee Mugs - Set of 2',
        category: 'Glassware & Mugs',
        price: 1299.00,
        compare_price: 1799.00,
        description: 'Generous 400ml pottery mugs with comfortable thumb-rest handles and unique gradient galaxy glaze. Retains beverage heat longer.',
        material: 'Artisanal Clay Ceramic',
        care_instructions: 'Microwave and dishwasher safe.',
        stock_quantity: 50,
        is_bestseller: false,
        is_featured: false,
        rating: 4.8,
        reviews_count: 27,
        images: [
          'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'
        ],
      },

      // Cookware
      {
        name: 'Granite Non-Stick Deep Casserole Pot with Tempered Glass Lid 28cm',
        category: 'Cookware',
        price: 4999.00,
        compare_price: 6999.00,
        description: '5-layer stone-derived granite coating providing PFOA-free release with minimal cooking oil. Induction-ready stainless base for even heat distribution.',
        material: 'Die-Cast Aluminum & Granite Coating',
        care_instructions: 'Use silicone or wooden utensils. Hand washing recommended to preserve coating longevity.',
        stock_quantity: 35,
        is_bestseller: true,
        is_featured: true,
        rating: 4.9,
        reviews_count: 73,
        images: [
          'https://images.unsplash.com/photo-1584990347449-39906666e1d2?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Heavy Gauge Tri-Ply Stainless Steel Kadai / Wok 3.5L',
        category: 'Cookware',
        price: 5499.00,
        compare_price: 7499.00,
        description: 'Professional grade 304 food-grade stainless steel interior with aluminum core and magnetic exterior. No hotspots, perfect for high-heat Pakistani curries and frying.',
        material: '18/10 Stainless Steel & Aluminum Core',
        care_instructions: '100% Dishwasher safe. Safe with metal spatulas.',
        stock_quantity: 30,
        is_bestseller: false,
        is_featured: false,
        rating: 4.7,
        reviews_count: 36,
        images: [
          'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Cast Iron Pre-Seasoned Skillet Pan 10.5 Inch',
        category: 'Cookware',
        price: 3299.00,
        compare_price: 4499.00,
        description: 'Factory pre-seasoned with 100% natural vegetable oil for a natural non-stick patina. Outstanding heat retention for searing steaks and baking flatbreads.',
        material: 'Cast Iron',
        care_instructions: 'Hand wash with warm water only, dry immediately on stove, and coat lightly with cooking oil.',
        stock_quantity: 40,
        is_bestseller: false,
        is_featured: false,
        rating: 4.8,
        reviews_count: 51,
        images: [
          'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80'
        ],
      },

      // Kitchen Tools & Gadgets
      {
        name: 'Luxury 24-Piece Golden Stainless Steel Cutlery Set with Gift Case',
        category: 'Kitchen Tools & Gadgets',
        price: 4599.00,
        compare_price: 6499.00,
        description: 'Service for 6 including dinner knives, dinner forks, tablespoons, and dessert teaspoons with mirror electroplated gold finish and ergonomic tapered handles.',
        material: '430 Food-Grade Stainless Steel & Gold Titanium Plating',
        care_instructions: 'Dishwasher safe. Avoid harsh abrasive scouring sponges.',
        stock_quantity: 55,
        is_bestseller: true,
        is_featured: true,
        rating: 5.0,
        reviews_count: 112,
        images: [
          'https://images.unsplash.com/photo-1615865417491-9941019fbc00?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Precision Digital Kitchen Scale with Backlit LCD Screen',
        category: 'Kitchen Tools & Gadgets',
        price: 1299.00,
        compare_price: 1999.00,
        description: 'Measures from 1g up to 10kg with accurate strain-gauge sensors. Includes tare function, unit conversions (g/ml/oz/lb), and battery indicator.',
        material: 'Brushed Stainless Steel Platform & ABS Polymer',
        care_instructions: 'Wipe surface with damp cloth. Do not immerse in water.',
        stock_quantity: 75,
        is_bestseller: false,
        is_featured: false,
        rating: 4.6,
        reviews_count: 29,
        images: [
          'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Prestige Stainless Steel Multi-Purpose Kitchen Scissor & Herb Shear',
        category: 'Kitchen Tools & Gadgets',
        price: 699.00,
        compare_price: 999.00,
        description: 'Heavy duty kitchen shears featuring integrated nutcracker, bottle opener, and micro-serrated blades for poultry bones and packaging.',
        material: 'German High-Carbon Stainless Steel',
        care_instructions: 'Dishwasher safe, dry thoroughly after washing.',
        stock_quantity: 100,
        is_bestseller: false,
        is_featured: false,
        rating: 4.5,
        reviews_count: 63,
        images: [
          'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Silicone & Solid Acacia Wood Cooking Utensils Set - 8 Pcs',
        category: 'Kitchen Tools & Gadgets',
        price: 2899.00,
        compare_price: 3999.00,
        description: 'Includes solid turner, slotted spatula, deep soup ladle, pasta server, and whisk with heat-resistant 230°C non-scratch silicone heads.',
        material: 'BPA-Free Silicone & Acacia Hardwood',
        care_instructions: 'Hand wash wooden handles to protect natural grain luster.',
        stock_quantity: 45,
        is_bestseller: true,
        is_featured: false,
        rating: 4.9,
        reviews_count: 48,
        images: [
          'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?auto=format&fit=crop&w=800&q=80'
        ],
      },

      // Food Storage Containers
      {
        name: '12-Grid Handcrafted Natural Acacia Wood Egg Holder Tray',
        category: 'Food Storage Containers',
        price: 1299.00,
        compare_price: 1699.00,
        description: 'Turned from solid seasoned acacia hardwood. Features 12 sculpted circular indentations with ergonomic paddle handle. Rustic country kitchen decor.',
        material: 'Natural Acacia Wood',
        care_instructions: 'Wipe clean with damp cloth. Periodically oil with food-safe mineral oil.',
        stock_quantity: 65,
        is_bestseller: true,
        is_featured: true,
        rating: 4.9,
        reviews_count: 88,
        images: [
          'https://images.unsplash.com/photo-1605371924599-2d0365da1ae0?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Airtight Borosilicate Glass Pantry Jars with Bamboo Lids - Set of 5',
        category: 'Food Storage Containers',
        price: 3199.00,
        compare_price: 4299.00,
        description: 'Stackable transparent storage jars with food-grade silicone airtight gasket lids. Keeps tea leaves, grains, lentils, and dry pasta fresh and moth-free.',
        material: 'Ultra-Clear Borosilicate Glass & Organic Bamboo',
        care_instructions: 'Glass jars are dishwasher and oven safe. Hand wash bamboo lids.',
        stock_quantity: 50,
        is_bestseller: true,
        is_featured: true,
        rating: 4.8,
        reviews_count: 92,
        images: [
          'https://images.unsplash.com/photo-1605371924599-2d0365da1ae0?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: '2-in-1 Fruit Strainer & Refrigerator Crisper Box with Locking Lid',
        category: 'Food Storage Containers',
        price: 999.00,
        compare_price: 1499.00,
        description: 'Wash, drain, and store fresh berries and salad vegetables in one unit. Internal removable colander basket prevents sogginess.',
        material: 'BPA-Free Food Grade Polypropylene',
        care_instructions: 'Top-rack dishwasher safe.',
        stock_quantity: 90,
        is_bestseller: false,
        is_featured: false,
        rating: 4.6,
        reviews_count: 37,
        images: [
          'https://images.unsplash.com/photo-1605371924599-2d0365da1ae0?auto=format&fit=crop&w=800&q=80'
        ],
      },

      // Serving & Dining Ware
      {
        name: 'Matte Black Melamine XLarge Party Serving Platter Tray',
        category: 'Serving & Dining Ware',
        price: 1249.00,
        compare_price: 1549.00,
        description: 'Heavyweight matte black melamine banquet tray with deep raised spill-guard rim and anti-slip textured bottom. Ideal for kebabs, rice dishes, and appetizers.',
        material: '100% Pure High-Density Melamine',
        care_instructions: 'Dishwasher safe. Heat resistant up to 120°C. Not for microwave use.',
        stock_quantity: 85,
        is_bestseller: false,
        is_featured: true,
        rating: 4.7,
        reviews_count: 44,
        images: [
          'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Modern Geometric Gold Wire Centerpiece Fruit Bowl',
        category: 'Serving & Dining Ware',
        price: 1299.00,
        compare_price: 1699.00,
        description: 'Architectural faceted wire basket with gleaming electroplated brass-gold finish. Ventilated open structure allows fruit to ripen evenly while beautifying dining tables.',
        material: 'Electroplated Carbon Steel Wire',
        care_instructions: 'Wipe with soft microfiber cloth to prevent watermarks.',
        stock_quantity: 70,
        is_bestseller: true,
        is_featured: true,
        rating: 4.8,
        reviews_count: 76,
        images: [
          'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80'
        ],
      },
      {
        name: 'Natural Acacia Wood Pizza & Cheese Board with Handle 14 Inch',
        category: 'Serving & Dining Ware',
        price: 1899.00,
        compare_price: 2499.00,
        description: 'Thick single-plank acacia hardwood charcuterie board with beveled edge and hanging leather strap. Knife-friendly surface for bread, cheeses, and grilled pizzas.',
        material: 'Acacia Hardwood',
        care_instructions: 'Hand wash with mild soap and water. Never soak in water.',
        stock_quantity: 40,
        is_bestseller: false,
        is_featured: false,
        rating: 4.8,
        reviews_count: 31,
        images: [
          'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=800&q=80'
        ],
      },
    ];

    const insertedProductIds: number[] = [];

    for (const prod of productsData) {
      const slug = slugify(prod.name);
      const catId = categoryMap.get(prod.category) || null;

      const res = await client.query(
        `INSERT INTO products (
          name, slug, description, price, compare_price, category_id,
          images, material, care_instructions, stock_quantity,
          is_bestseller, is_featured, rating, reviews_count, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, true)
        ON CONFLICT (slug) DO UPDATE
        SET name = EXCLUDED.name,
            description = EXCLUDED.description,
            price = EXCLUDED.price,
            compare_price = EXCLUDED.compare_price,
            category_id = EXCLUDED.category_id,
            images = EXCLUDED.images,
            material = EXCLUDED.material,
            care_instructions = EXCLUDED.care_instructions,
            stock_quantity = EXCLUDED.stock_quantity,
            is_bestseller = EXCLUDED.is_bestseller,
            is_featured = EXCLUDED.is_featured,
            rating = EXCLUDED.rating,
            reviews_count = EXCLUDED.reviews_count
        RETURNING id`,
        [
          prod.name,
          slug,
          prod.description,
          prod.price,
          prod.compare_price,
          catId,
          prod.images,
          prod.material,
          prod.care_instructions,
          prod.stock_quantity,
          prod.is_bestseller,
          prod.is_featured,
          prod.rating,
          prod.reviews_count,
        ]
      );
      insertedProductIds.push(res.rows[0].id);
    }
    console.log(`   ✅ Seeded ${insertedProductIds.length} crockery products.`);

    // 5. Seed Users & Profiles
    console.log('👤 Step 4: Seeding Admin & Customer Accounts...');
    const hashedAdminPassword = await bcrypt.hash('admin123', 10);
    const hashedCustomerPassword = await bcrypt.hash('customer123', 10);

    // Ensure public.profiles table exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS public.profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        role TEXT DEFAULT 'customer',
        avatar_url TEXT,
        password TEXT NOT NULL DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);

    const usersData = [
      {
        name: 'SF Crockery Administrator',
        email: 'admin@smcrockery.pk',
        password: hashedAdminPassword,
        role: 'admin',
        phone: '+92 305 7157770',
        address: 'Dhedhi Business Avenue, SITE Area',
        city: 'Karachi',
      },
      {
        name: 'SF Crockery Administrator',
        email: 'admin@smcrockery.com',
        password: hashedAdminPassword,
        role: 'admin',
        phone: '+92 305 7157770',
        address: 'Dhedhi Business Avenue, SITE Area',
        city: 'Karachi',
      },
      {
        name: 'Zohaib Uddin',
        email: 'customer@example.pk',
        password: hashedCustomerPassword,
        role: 'customer',
        phone: '+92 300 1234567',
        address: 'House 42, Block 4, Clifton',
        city: 'Karachi',
      },
      {
        name: 'Amina Tariq',
        email: 'amina@example.pk',
        password: hashedCustomerPassword,
        role: 'customer',
        phone: '+92 321 9876543',
        address: 'Sector F-7/2, Street 18',
        city: 'Islamabad',
      },
    ];

    const userIds: number[] = [];
    for (const u of usersData) {
      // 1. Insert into users table
      const res = await client.query(
        `INSERT INTO users (name, email, password, role, phone, address, city)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO UPDATE
         SET name = EXCLUDED.name,
             password = EXCLUDED.password,
             role = EXCLUDED.role,
             phone = EXCLUDED.phone,
             address = EXCLUDED.address,
             city = EXCLUDED.city
         RETURNING id`,
        [u.name, u.email, u.password, u.role, u.phone, u.address, u.city]
      );
      userIds.push(res.rows[0].id);

      // 2. Insert into public.profiles table
      await client.query(
        `INSERT INTO public.profiles (full_name, email, password, role, phone)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO UPDATE
         SET full_name = EXCLUDED.full_name,
             password = EXCLUDED.password,
             role = EXCLUDED.role,
             phone = EXCLUDED.phone,
             updated_at = CURRENT_TIMESTAMP`,
        [u.name, u.email.toLowerCase(), u.password, u.role, u.phone]
      );
    }
    console.log(`   ✅ Seeded test accounts in both users and profiles (Admin: admin@smcrockery.pk / admin123).`);

    // 6. Seed Sample Orders and Cart Items
    console.log('📦 Step 5: Seeding Sample Orders and Cart Items...');
    if (userIds.length > 1 && insertedProductIds.length >= 4) {
      const customerId = userIds[1];

      // Sample Order 1: Delivered
      const order1Res = await client.query(
        `INSERT INTO orders (
          order_number, user_id, status, total_amount, shipping_fee,
          shipping_address, payment_method, payment_status, created_at
        ) VALUES (
          'SMC-84912', $1, 'Delivered', 4998.00, 0.00,
          $2, 'Cash on Delivery', 'Paid', NOW() - INTERVAL '5 days'
        )
        ON CONFLICT (order_number) DO NOTHING
        RETURNING id`,
        [
          customerId,
          JSON.stringify({
            fullName: 'Zohaib Uddin',
            phone: '+92 300 1234567',
            email: 'customer@example.pk',
            address: 'House 42, Block 4, Clifton',
            city: 'Karachi',
            province: 'Sindh',
            postalCode: '75600',
          }),
        ]
      );

      if (order1Res.rows.length > 0) {
        const orderId = order1Res.rows[0].id;
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price)
           VALUES ($1, $2, 1, 3499.00), ($1, $3, 1, 1499.00)`,
          [orderId, insertedProductIds[1], insertedProductIds[4]]
        );
      }

      // Sample Order 2: Processing
      const order2Res = await client.query(
        `INSERT INTO orders (
          order_number, user_id, status, total_amount, shipping_fee,
          shipping_address, payment_method, payment_status, created_at
        ) VALUES (
          'SMC-91045', $1, 'Processing', 5249.00, 0.00,
          $2, 'Cash on Delivery', 'Pending', NOW() - INTERVAL '1 day'
        )
        ON CONFLICT (order_number) DO NOTHING
        RETURNING id`,
        [
          customerId,
          JSON.stringify({
            fullName: 'Zohaib Uddin',
            phone: '+92 300 1234567',
            email: 'customer@example.pk',
            address: 'House 42, Block 4, Clifton',
            city: 'Karachi',
            province: 'Sindh',
            postalCode: '75600',
          }),
        ]
      );

      if (order2Res.rows.length > 0) {
        const orderId = order2Res.rows[0].id;
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price)
           VALUES ($1, $2, 1, 1299.00), ($1, $3, 1, 3950.00)`,
          [orderId, insertedProductIds[13], insertedProductIds[0]]
        );
      }

      // Sample Cart Items for Customer
      await client.query(
        `INSERT INTO cart_items (user_id, product_id, quantity)
         VALUES ($1, $2, 2), ($1, $3, 1)
         ON CONFLICT (user_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
        [customerId, insertedProductIds[3], insertedProductIds[9]]
      );

      console.log('   ✅ Seeded sample customer orders and cart items.');
    }

    await client.query('COMMIT');
    console.log('\n🎉 SF Crockery Database seeding completed successfully!\n');

    // Display counts summary
    const [cats, prods, usrs, ords] = await Promise.all([
      client.query('SELECT COUNT(*) FROM categories'),
      client.query('SELECT COUNT(*) FROM products'),
      client.query('SELECT COUNT(*) FROM users'),
      client.query('SELECT COUNT(*) FROM orders'),
    ]);

    console.log('📊 Current Database Summary:');
    console.log(`   - Categories: ${cats.rows[0].count}`);
    console.log(`   - Products:   ${prods.rows[0].count}`);
    console.log(`   - Users:      ${usrs.rows[0].count}`);
    console.log(`   - Orders:     ${ords.rows[0].count}\n`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error executing database seeding:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Execute directly if run as a standalone script
if (process.argv[1]?.includes('seed')) {
  seedDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Fatal seeding error:', err);
      await pool.end();
      process.exit(1);
    });
}
