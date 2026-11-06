-- =========================================================================
-- SM Crockery: High-Performance Database Indexing Script for Neon PostgreSQL
-- =========================================================================
-- This script adds essential B-Tree indexes to accelerate high-traffic
-- storefront and admin operations, eliminate sequential table scans,
-- and optimize query execution plans on Neon Serverless PostgreSQL.
-- =========================================================================

-- 1. Products Table Indexes
-- Accelerate catalog browsing by category, active status filtering, and price bounds
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_price ON public.products(price);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured_bestseller ON public.products(is_featured, is_bestseller) WHERE is_active = true;

-- 2. Orders & Order Items Indexes
-- Accelerate customer order history lookups, admin status filters, and analytics aggregations
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);

-- 3. Shopping Cart & Wishlist Indexes
-- Accelerate user cart and wishlist retrieval on page navigation
CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON public.cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_user_id ON public.wishlist(user_id);
CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON public.addresses(user_id);

-- 4. User Profiles & Authentication Indexes
-- Accelerate login lookups by email and role-based filtering in admin panel
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_reset_token ON public.profiles(reset_password_token) WHERE reset_password_token IS NOT NULL;

-- 5. Product Reviews Indexes
-- Accelerate average rating calculations and approved review listings
CREATE INDEX IF NOT EXISTS idx_reviews_product_approved ON public.reviews(product_id, is_approved);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);

-- 6. Notifications & Contact Inquiries Indexes
-- Accelerate unread notifications query and admin contact moderation
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_messages_status_created ON public.messages(is_read, replied, created_at DESC);

-- =========================================================================
-- Execution Instructions:
-- 1. Via Neon Web Console:
--    Open your Neon dashboard -> Project -> SQL Editor. Paste this script
--    and click "Run".
-- 2. Via psql Terminal:
--    psql "<YOUR_DATABASE_URL>" -f src/seed/addIndexes.sql
-- =========================================================================
