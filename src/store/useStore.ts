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
  // Cart Initial State
  cart: [
    { product: PRODUCTS[0], quantity: 1 },
    { product: PRODUCTS[1], quantity: 2 },
  ],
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
  priceRange: [1200, 2000],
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
      priceRange: [1200, 2000],
      sortOption: 'featured',
    }),

  // Quick View
  quickViewProduct: null,
  setQuickViewProduct: (product) => set({ quickViewProduct: product }),

  // User Auth & Seed Orders
  user: {
    name: 'Zohaib Uddin',
    email: 'zohaibuddin3768@gmail.com',
    phone: '+92 305 7157770',
    address: 'Dhedhi Business Avenue, SITE Area',
    city: 'Karachi',
  },
  login: (userData) => set({ user: userData }),
  logout: () => set({ user: null }),
  updateUserProfile: (profile) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...profile } : null,
    })),

  orders: [
    {
      id: 'SMC-84912',
      date: 'Oct 28, 2026',
      status: 'Delivered',
      items: [
        { product: PRODUCTS[0], quantity: 1 },
        { product: PRODUCTS[2], quantity: 1 },
      ],
      subtotal: 2598,
      shipping: 250,
      total: 2848,
      shippingAddress: {
        fullName: 'Zohaib Uddin',
        email: 'zohaibuddin3768@gmail.com',
        phone: '+92 305 7157770',
        address: 'Dhedhi Business Avenue, SITE Area',
        city: 'Karachi',
        postalCode: '75700',
        province: 'Sindh',
      },
      paymentMethod: 'Cash on Delivery',
    },
    {
      id: 'SMC-91045',
      date: 'Yesterday',
      status: 'Processing',
      items: [
        { product: PRODUCTS[1], quantity: 2 },
      ],
      subtotal: 2598,
      shipping: 250,
      total: 2848,
      shippingAddress: {
        fullName: 'Zohaib Uddin',
        email: 'zohaibuddin3768@gmail.com',
        phone: '+92 305 7157770',
        address: 'Dhedhi Business Avenue, SITE Area',
        city: 'Karachi',
        postalCode: '75700',
        province: 'Sindh',
      },
      paymentMethod: 'Cash on Delivery',
    },
  ],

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

    set((s) => ({
      orders: [newOrder, ...s.orders],
      cart: [],
    }));

    return newOrder;
  },

  // Wishlist
  wishlist: [PRODUCTS[2], PRODUCTS[3]],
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
