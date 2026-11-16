export interface Review {
  id: number;
  product_id: number;
  user_id: string;
  user_name: string | null;
  rating: number;
  comment: string;
  images: string[];
  is_approved: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CreateReviewDTO {
  product_id: number;
  rating: number;
  comment: string;
  images?: string[];
}

export interface Notification {
  id: number;
  user_id: string | null;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  read_at?: string | null;
  link?: string | null;
  metadata?: any;
  created_at?: string;
}

export interface CreateBroadcastDTO {
  type: string;
  title: string;
  message: string;
}

export interface AnalyticsOverview {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  pendingOrders: number;
}

export interface DailySalesData {
  date: string;
  revenue: number;
}

export interface TopSellingProduct {
  product_id: number;
  name: string;
  image: string | null;
  total_sold: number;
  total_revenue: number;
}

export interface RecentOrderOverview {
  id: number;
  order_number: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  status: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
}
