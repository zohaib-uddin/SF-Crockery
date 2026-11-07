import { create } from 'zustand';
import { Product, PRODUCTS } from '../data/dummyData.ts';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface UserSession {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
}

export interface Order {
  id: string;
  date: string;
  status: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  shippingAddress: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    postalCode: string;
    province: string;
  };
  paymentMethod: string;
}

export interface ToastNotification {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'error';
}

interface StoreState {
  // Catalog Products & Categories (Fetched from Neon DB / API)
  products: Product[];
  categories: any[];
  isCatalogLoading: boolean;
  fetchCatalog: () => Promise<void>;
  fetchUserOrders: () => Promise<void>;

  // Cart
  cart: CartItem[];
  isCartOpen: boolean;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setCartOpen: (open: boolean) => void;
  getCartTotal: () => number;
  getCartItemCount: () => number;

  // Catalog Filters & Sorting
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (categoryId: string) => void;
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  priceRange: [number, number];
  setPriceRange: (range: [number, number]) => void;
  sortOption: string;
  setSortOption: (option: string) => void;
  gridColumns: 2 | 3 | 4 | 5;
  setGridColumns: (cols: 2 | 3 | 4 | 5) => void;
  resetFilters: () => void;

  // Quick View Modal
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  // User Auth State & Orders
  user: UserSession | null;
  login: (userData: UserSession) => void;
  logout: () => void;
  updateUserProfile: (profile: Partial<UserSession>) => void;
  orders: Order[];
  placeOrder: (shippingDetails: any, paymentMethod?: string) => Order;

  // Wishlist
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;

  // Toast Notifications
  toasts: ToastNotification[];
  addToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  removeToast: (id: string) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  // Catalog Products & Categories (Fetched from Neon DB / API)
  products: PRODUCTS,
  categories: [],
  isCatalogLoading: false,

  fetchCatalog: async () => {
    try {
      set({ isCatalogLoading: true });
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/products?limit=100').then((r) => r.json()).catch(() => null),
        fetch('/api/categories').then((r) => r.json()).catch(() => null),
      ]);

      if (prodRes?.success && Array.isArray(prodRes?.data?.products) && prodRes.data.products.length > 0) {
        const mappedProducts: Product[] = prodRes.data.products.map((p: any) => {
          const price = Number(p.price || 0);
          const comparePrice = p.compare_price ? Number(p.compare_price) : price;
          const discountPercent = comparePrice > price ? Math.round(((comparePrice - price) / comparePrice) * 100) : 0;
          const firstImage = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg';

          return {
            id: String(p.id),
            name: p.name,
            title: p.name,
            slug: p.slug,
            price,
            discountedPrice: price,
            originalPrice: comparePrice,
            discountPercent,
            category: p.category_name || 'Kitchen & Dining',
            categoryId: String(p.category_id || '1'),
            brand: 'SM Crockery',
            imageUrl: firstImage,
            images: Array.isArray(p.images) ? p.images : [firstImage],
            description: p.description || p.short_description || '',
            material: p.material || '',
            stockQuantity: Number(p.stock_quantity || 0),
            rating: Number(p.rating || 4.9),
            ratingCount: Number(p.reviews_count || 42),
            soldCount: 120,
            isFeatured: Boolean(p.is_featured),
            isBestseller: Boolean(p.is_bestseller),
            isSoldOut: Number(p.stock_quantity || 0) <= 0,
          };
        });

        set({ products: mappedProducts });
      }

      if (catRes?.success && Array.isArray(catRes?.data)) {
        set({ categories: catRes.data });
      }
    } catch (err) {
      console.warn('Note on catalog fetch:', err);
    } finally {
      set({ isCatalogLoading: false });
    }
  },

  fetchUserOrders: async () => {
    try {
      const token = localStorage.getItem('customer_token');
      if (!token) return;
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data?.data)) {
        const mappedOrders: Order[] = data.data.map((o: any) => ({
          id: o.order_number || String(o.id),
          date: o.created_at ? new Date(o.created_at).toLocaleDateString() : 'Recent',
          status: o.status === 'delivered' ? 'Delivered' : o.status === 'shipped' ? 'Shipped' : 'Processing',
          items: [],
          subtotal: parseFloat(o.subtotal || o.total_amount),
          shipping: parseFloat(o.shipping_fee || 0),
          total: parseFloat(o.total_amount),
          shippingAddress: typeof o.shipping_address === 'string' ? JSON.parse(o.shipping_address) : (o.shipping_address || {}),
          paymentMethod: o.payment_method || 'Cash on Delivery',
        }));
        set({ orders: mappedOrders });
      }
    } catch (_) {}
  },

  // Cart Initial State: Clean empty cart by default (no dummy items)
  cart: [],
  isCartOpen: false,

  addToCart: (product, quantity = 1) => {
    set((state) => {
      const existingIndex = state.cart.findIndex((item) => item.product.id === product.id);
      let updatedCart: CartItem[];
      if (existingIndex > -1) {
        updatedCart = [...state.cart];
        updatedCart[existingIndex].quantity += quantity;
      } else {
        updatedCart = [...state.cart, { product, quantity }];
      }

      // Add auto-toast
      const toastId = 'toast-' + Date.now();
      const newToast: ToastNotification = {
        id: toastId,
        message: `${product.title || product.name} added to cart!`,
        type: 'success',
      };

      setTimeout(() => {
        get().removeToast(toastId);
      }, 3000);

      return {
        cart: updatedCart,
        toasts: [...state.toasts, newToast],
      };
    });
  },

  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter((item) => item.product.id !== productId),
    }));
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }
    set((state) => ({
      cart: state.cart.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      ),
    }));
  },

  clearCart: () => set({ cart: [] }),
  setCartOpen: (open) => set({ isCartOpen: open }),

  getCartTotal: () => {
    return get().cart.reduce((total, item) => total + item.product.discountedPrice * item.quantity, 0);
  },

  getCartItemCount: () => {
    return get().cart.reduce((count, item) => count + item.quantity, 0);
  },

  // Filters & Catalog
  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),
  selectedCategory: 'all',
  setSelectedCategory: (categoryId) => set({ selectedCategory: categoryId }),
  selectedBrand: 'all',
  setSelectedBrand: (brand) => set({ selectedBrand: brand }),
  priceRange: [1200, 20000],
  setPriceRange: (range) => set({ priceRange: range }),
  sortOption: 'featured',
  setSortOption: (option) => set({ sortOption: option }),
  gridColumns: 4,
  setGridColumns: (cols) => set({ gridColumns: cols }),

  resetFilters: () =>
    set({
      searchQuery: '',
      selectedCategory: 'all',
      selectedBrand: 'all',
      priceRange: [1200, 20000],
      sortOption: 'featured',
    }),

  // Quick View
  quickViewProduct: null,
  setQuickViewProduct: (product) => set({ quickViewProduct: product }),

  // User Auth: Initialize strictly from real stored session, NO HARDCODED DUMMY USER
  user: (() => {
    try {
      const token = localStorage.getItem('customer_token');
      const stored = localStorage.getItem('customer_user');
      if (token && stored) {
        return JSON.parse(stored);
      }
    } catch {}
    return null;
  })(),

  login: (userData) => set({ user: userData }),

  logout: () => {
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_user');
    sessionStorage.removeItem('customer_token');
    sessionStorage.removeItem('customer_user');
    set({ user: null, orders: [], cart: [], wishlist: [] });
  },

  updateUserProfile: (profile) =>
    set((state) => {
      const updated = state.user ? { ...state.user, ...profile } : null;
      if (updated) {
        localStorage.setItem('customer_user', JSON.stringify(updated));
      }
      return { user: updated };
    }),

  // Real Orders List: Empty by default
  orders: [],

  placeOrder: (shippingDetails, paymentMethod = 'Cash on Delivery') => {
    const state = get();
    const subtotal = state.getCartTotal();
    const shipping = subtotal >= 5000 ? 0 : 250;
    const total = subtotal + shipping;
    const orderId = 'SMC-' + Math.floor(10000 + Math.random() * 90000);

    const newOrder: Order = {
      id: orderId,
      date: 'Just now',
      status: 'Processing',
      items: [...state.cart],
      subtotal,
      shipping,
      total,
      shippingAddress: shippingDetails,
      paymentMethod,
    };

    // Save directly to Neon database via backend API
    try {
      const token = localStorage.getItem('customer_token');
      fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          items: state.cart.map((c) => ({
            productId: c.product.id,
            name: c.product.title || c.product.name,
            price: c.product.discountedPrice,
            quantity: c.quantity,
            image: c.product.imageUrl || (c.product as any).images?.[0] || '',
          })),
          shippingAddress: shippingDetails,
          paymentMethod,
        }),
      }).catch((err) => console.error('Order save error:', err));
    } catch (err) {
      console.error('Order network error:', err);
    }

    set((s) => ({
      orders: [newOrder, ...s.orders],
      cart: [],
    }));

    return newOrder;
  },

  // Wishlist: Clean empty wishlist by default (no dummy items)
  wishlist: [],
  toggleWishlist: (product) => {
    set((state) => {
      const exists = state.wishlist.some((p) => p.id === product.id);
      const updatedWishlist = exists
        ? state.wishlist.filter((p) => p.id !== product.id)
        : [...state.wishlist, product];

      const toastId = 'wish-' + Date.now();
      const message = exists
        ? `${product.title} removed from Wishlist`
        : `${product.title} saved to Wishlist!`;

      setTimeout(() => {
        get().removeToast(toastId);
      }, 3000);

      return {
        wishlist: updatedWishlist,
        toasts: [...state.toasts, { id: toastId, message, type: 'info' }],
      };
    });
  },
  isInWishlist: (productId) => {
    return get().wishlist.some((p) => p.id === productId);
  },

  // Toast Notifications
  toasts: [],
  addToast: (message, type = 'success') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4);
    set((state) => ({
      toasts: [...state.toasts, { id, message, type }],
    }));
    setTimeout(() => {
      get().removeToast(id);
    }, 3000);
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));
