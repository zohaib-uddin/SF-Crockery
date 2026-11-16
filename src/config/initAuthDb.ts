import bcrypt from 'bcryptjs';
import { pool } from './db.ts';

async function executeSql(client: any, sql: string, description?: string): Promise<void> {
  try {
    await client.query(sql);
  } catch (err: any) {
    // Ignore already exists, duplicate column, or non-fatal constraint errors
    if (
      err.code === '42701' || // duplicate_column
      err.code === '42P07' || // duplicate_table
      err.code === '23505' || // unique_violation
      err.code === '42710'    // duplicate_object
    ) {
      return;
    }
    if (description) {
      console.warn(`⚠️ Migration note (${description}):`, err.message);
    }
  }
}

export async function initAuthSchema(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD')) {
    console.log('ℹ️ Database schema migration skipped (Awaiting live database credentials in .env)');
    return;
  }

  // Connect with retry for transient network/DNS issues (e.g. EAI_AGAIN)
  let client: any = null;
  const maxRetries = 4;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      client = await pool.connect();
      break;
    } catch (err: any) {
      if (attempt === maxRetries) {
        console.error('⚠️ Could not connect to database for schema migration:', err.message);
        return;
      }
      console.log(`⏳ Database connection retry (${attempt}/${maxRetries})... waiting 1.5s`);
      await new Promise((res) => setTimeout(res, 1500));
    }
  }

  try {
    console.log('🔄 Verifying and synchronizing database schema (users, products, categories, orders)...');

    // 1. Extensions
    await executeSql(client, `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    await executeSql(client, `CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    // 2. Categories table & columns
    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        image_url TEXT,
        display_order INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`,
      'categories table'
    );
    await executeSql(client, `ALTER TABLE categories ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;`);
    await executeSql(client, `ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_url TEXT;`);
    await executeSql(client, `ALTER TABLE categories ADD COLUMN IF NOT EXISTS icon TEXT;`);

    // 3. Products table & columns
    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        description TEXT,
        short_description TEXT,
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
      );`,
      'products table'
    );
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS short_description TEXT;`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_price DECIMAL(10, 2);`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS material VARCHAR(100);`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS care_instructions TEXT;`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER DEFAULT 0;`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS is_bestseller BOOLEAN DEFAULT false;`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS rating DECIMAL(2, 1) DEFAULT 0.0;`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS reviews_count INTEGER DEFAULT 0;`);
    await executeSql(client, `ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;`);

    // 4. Users table (standard schema used across repo)
    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'customer',
        phone VARCHAR(50),
        address TEXT,
        city VARCHAR(100),
        reset_password_token TEXT,
        reset_password_expires TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`,
      'users table'
    );
    await executeSql(client, `ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'customer';`);
    await executeSql(client, `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(50);`);
    await executeSql(client, `ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;`);
    await executeSql(client, `ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);`);
    await executeSql(client, `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_token TEXT;`);
    await executeSql(client, `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_password_expires TIMESTAMP WITH TIME ZONE;`);

    // 5. public.profiles table (UUID-based profile sync)
    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS public.profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        role TEXT DEFAULT 'customer',
        avatar_url TEXT,
        password TEXT NOT NULL DEFAULT '',
        reset_password_token TEXT,
        reset_password_expires TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`,
      'profiles table'
    );
    await executeSql(client, `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password TEXT NOT NULL DEFAULT '';`);
    await executeSql(client, `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'customer';`);
    await executeSql(client, `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;`);
    await executeSql(client, `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;`);

    // 6. Seed essential Admin Account into both users and profiles tables
    const adminHashedPw = await bcrypt.hash('admin123', 10);
    await executeSql(
      client,
      `INSERT INTO users (name, email, password, role, phone)
       VALUES ('SF Crockery Administrator', 'admin@smcrockery.pk', '${adminHashedPw}', 'admin', '+92 305 7157770')
       ON CONFLICT (email) DO UPDATE
       SET role = 'admin', password = EXCLUDED.password;`,
      'sync admin in users'
    );
    await executeSql(
      client,
      `INSERT INTO public.profiles (full_name, email, password, role, phone)
       VALUES ('SF Crockery Administrator', 'admin@smcrockery.pk', '${adminHashedPw}', 'admin', '+92 305 7157770')
       ON CONFLICT (email) DO UPDATE
       SET role = 'admin', password = EXCLUDED.password;`,
      'sync admin in profiles'
    );

    // 7. Orders & order_items
    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        order_number VARCHAR(100) UNIQUE NOT NULL,
        invoice_id VARCHAR(100) UNIQUE,
        user_id TEXT,
        status VARCHAR(50) DEFAULT 'Processing',
        subtotal DECIMAL(10, 2) DEFAULT 0.00,
        discount_amount DECIMAL(10, 2) DEFAULT 0.00,
        coupon_code VARCHAR(50),
        shipping_fee DECIMAL(10, 2) DEFAULT 0.00,
        total_amount DECIMAL(10, 2) NOT NULL,
        shipping_address JSONB NOT NULL,
        billing_address JSONB,
        contact_email VARCHAR(255),
        contact_phone VARCHAR(50),
        step2_phone VARCHAR(50),
        shipping_full_name VARCHAR(255),
        billing_full_name VARCHAR(255),
        billing_phone VARCHAR(50),
        is_verified BOOLEAN DEFAULT false,
        payment_method VARCHAR(100) DEFAULT 'Cash on Delivery',
        payment_status VARCHAR(50) DEFAULT 'Pending',
        tracking_id VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`,
      'orders table'
    );
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS invoice_id VARCHAR(100);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10, 2) DEFAULT 0.00;`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10, 2) DEFAULT 0.00;`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(50);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_id VARCHAR(100);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes TEXT;`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS billing_address JSONB;`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(50);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS step2_phone VARCHAR(50);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_full_name VARCHAR(255);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS billing_full_name VARCHAR(255);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS billing_phone VARCHAR(50);`);
    await executeSql(client, `ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false;`);
    await executeSql(
      client,
      `UPDATE orders SET invoice_id = 'INV-' || REPLACE(REPLACE(order_number, 'SFC-', ''), 'SMC-', '') WHERE invoice_id IS NULL AND order_number IS NOT NULL;`,
      'backfill orders.invoice_id'
    );

    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        product_name VARCHAR(255),
        product_image TEXT,
        quantity INTEGER NOT NULL DEFAULT 1,
        price DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`,
      'order_items table'
    );
    await executeSql(client, `ALTER TABLE order_items ADD COLUMN IF NOT EXISTS product_name VARCHAR(255);`);
    await executeSql(client, `ALTER TABLE order_items ADD COLUMN IF NOT EXISTS product_image TEXT;`);

    // 8. Auxiliary Tables: cart_items, wishlist, addresses, messages, coupons, reviews, notifications
    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS cart_items (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL DEFAULT 1,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, product_id)
      );`
    );

    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS wishlist (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, product_id)
      );`
    );

    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS addresses (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        address TEXT NOT NULL,
        street_address TEXT,
        house_apartment TEXT,
        landmark TEXT,
        city VARCHAR(100) NOT NULL,
        province VARCHAR(100),
        postal_code VARCHAR(50),
        country VARCHAR(100) DEFAULT 'Pakistan',
        special_instructions TEXT,
        is_primary BOOLEAN DEFAULT false,
        is_default BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`
    );
    await executeSql(client, `ALTER TABLE addresses ADD COLUMN IF NOT EXISTS street_address TEXT;`);
    await executeSql(client, `ALTER TABLE addresses ADD COLUMN IF NOT EXISTS house_apartment TEXT;`);
    await executeSql(client, `ALTER TABLE addresses ADD COLUMN IF NOT EXISTS landmark TEXT;`);
    await executeSql(client, `ALTER TABLE addresses ADD COLUMN IF NOT EXISTS province VARCHAR(100);`);
    await executeSql(client, `ALTER TABLE addresses ADD COLUMN IF NOT EXISTS is_default BOOLEAN DEFAULT false;`);
    await executeSql(
      client,
      `UPDATE addresses SET is_default = COALESCE(is_primary, false) WHERE is_default IS DISTINCT FROM COALESCE(is_primary, false);`,
      'sync addresses.is_default'
    );

    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        subject VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT false,
        replied BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`
    );

    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS coupons (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        discount_percentage DECIMAL(5, 2) NOT NULL,
        start_date TIMESTAMP WITH TIME ZONE NOT NULL,
        end_date TIMESTAMP WITH TIME ZONE NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`
    );

    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL,
        user_name VARCHAR(255),
        rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
        comment TEXT NOT NULL,
        images TEXT[] DEFAULT '{}',
        is_approved BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`
    );

    await executeSql(
      client,
      `CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id TEXT,
        type VARCHAR(50) NOT NULL DEFAULT 'broadcast',
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );`
    );

    console.log('✅ Database schema migration complete: tables & columns verified.');
  } catch (err: any) {
    console.error('⚠️ Schema migration notice:', err.message);
  } finally {
    if (client) {
      client.release();
    }
  }
}
