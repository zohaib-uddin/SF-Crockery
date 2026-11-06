export interface CartProductDetails {
  id: number;
  name: string;
  slug: string;
  price: number;
  compare_price?: number | null;
  images: string[];
  stock_quantity: number;
  is_active: boolean;
}

export interface CartItem {
  id: number;
  user_id: string;
  product_id: number;
  quantity: number;
  created_at?: string;
  updated_at?: string;
  subtotal: number;
  product: CartProductDetails;
}

export interface CartData {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  shippingFee: number;
  total: number;
}

export interface AddToCartDTO {
  product_id: number;
  quantity: number;
}

export interface UpdateCartDTO {
  quantity: number;
}

export interface WishlistProductDetails {
  id: number;
  name: string;
  slug: string;
  price: number;
  compare_price?: number | null;
  images: string[];
  stock_quantity?: number;
  is_active?: boolean;
}

export interface WishlistItem {
  id: number;
  user_id: string;
  product_id: number;
  created_at?: string;
  product: WishlistProductDetails;
}

export interface AddToWishlistDTO {
  product_id: number;
}

export interface Address {
  id: number;
  user_id: string;
  full_name: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string | null;
  country: string;
  special_instructions: string | null;
  is_primary: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateAddressDTO {
  full_name: string;
  phone: string;
  address: string;
  city: string;
  postal_code?: string;
  country?: string;
  special_instructions?: string;
  is_primary?: boolean;
}

export interface UpdateAddressDTO {
  full_name?: string;
  phone?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  special_instructions?: string;
  is_primary?: boolean;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  is_read: boolean;
  replied: boolean;
  created_at?: string;
}

export interface CreateMessageDTO {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}
