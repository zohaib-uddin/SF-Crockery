export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  icon?: string | null;
  display_order: number;
  created_at?: string;
  products_count?: number;
}

export interface CreateCategoryDTO {
  name: string;
  slug?: string;
  description?: string;
  image_url?: string;
  icon?: string;
  display_order?: number;
}

export interface UpdateCategoryDTO {
  name?: string;
  slug?: string;
  description?: string;
  image_url?: string;
  icon?: string;
  display_order?: number;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  short_description?: string | null;
  price: number | string;
  compare_price?: number | string | null;
  category_id: number | null;
  category_name?: string | null;
  category_slug?: string | null;
  images: string[];
  material?: string | null;
  brand?: string | null;
  origin?: string | null;
  dishwasher_safe?: boolean;
  microwave_safe?: boolean;
  key_highlights?: string[] | null;
  care_instructions?: string | null;
  stock_quantity: number;
  sold_count?: number;
  is_bestseller: boolean;
  is_featured: boolean;
  rating?: number | string;
  reviews_count?: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateProductDTO {
  name: string;
  slug?: string;
  description?: string;
  short_description?: string;
  price: number;
  compare_price?: number;
  category_id?: number;
  images?: string[];
  stock_quantity?: number;
  is_bestseller?: boolean;
  is_featured?: boolean;
  is_active?: boolean;
  material?: string;
  brand?: string;
  origin?: string;
  dishwasher_safe?: boolean;
  microwave_safe?: boolean;
  key_highlights?: string[];
  care_instructions?: string;
}

export interface UpdateProductDTO {
  name?: string;
  slug?: string;
  description?: string;
  short_description?: string;
  price?: number;
  compare_price?: number;
  category_id?: number;
  images?: string[];
  stock_quantity?: number;
  is_bestseller?: boolean;
  is_featured?: boolean;
  is_active?: boolean;
  material?: string;
  brand?: string;
  origin?: string;
  dishwasher_safe?: boolean;
  microwave_safe?: boolean;
  key_highlights?: string[];
  care_instructions?: string;
}

export interface ProductFilterQuery {
  page?: string;
  limit?: string;
  categoryId?: string;
  minPrice?: string;
  maxPrice?: string;
  isFeatured?: string;
  isBestseller?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'rating_desc' | string;
  q?: string;
  includeInactive?: string;
}

export interface PaginatedProductsResponse {
  products: Product[];
  totalProducts: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}
