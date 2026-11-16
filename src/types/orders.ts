export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface Coupon {
  id: number;
  code: string;
  discount_percentage: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateCouponDTO {
  code: string;
  discount_percentage: number;
  start_date: string;
  end_date: string;
  is_active?: boolean;
}

export interface ValidateCouponDTO {
  code: string;
  cartTotal: number;
}

export interface CouponValidationResult {
  code: string;
  discount_percentage: number;
  discount_amount: number;
  original_total: number;
  new_total: number;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string | null;
  category_name?: string | null;
  category?: string | null;
  quantity: number;
  price: number;
  created_at?: string;
}

export interface Order {
  id: number;
  order_number: string;
  invoice_id?: string | null;
  user_id: string;
  status: OrderStatus;
  subtotal: number;
  discount_amount: number;
  coupon_code: string | null;
  shipping_fee: number;
  total_amount: number;
  shipping_address: any;
  billing_address?: any;
  contact_email?: string | null;
  contact_phone?: string | null;
  step2_phone?: string | null;
  shipping_full_name?: string | null;
  billing_full_name?: string | null;
  billing_phone?: string | null;
  is_verified?: boolean;
  payment_method: string;
  payment_status: string;
  tracking_id: string | null;
  notes: string | null;
  stock_deducted?: boolean;
  items?: OrderItem[];
  created_at?: string;
  updated_at?: string;
}

export interface CheckoutDTO {
  shipping_address_id?: number;
  shipping_address?: {
    full_name: string;
    phone: string;
    address: string;
    city: string;
    postal_code?: string;
    country?: string;
    special_instructions?: string;
  };
  billing_address?: any;
  payment_method?: string;
  notes?: string;
  coupon_code?: string;
}

export interface UpdateOrderStatusDTO {
  status: OrderStatus;
  tracking_id?: string;
  payment_status?: string;
}
