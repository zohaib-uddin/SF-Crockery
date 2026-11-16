import { create } from 'zustand';
import { Product } from '../data/dummyData.ts';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../utils/formatters.ts';

const toFiniteNumber = (val: any, fallback = 0): number => {
  if (val === undefined || val === null || val === '') return fallback;
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
};

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface UserSession {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  role?: string;
}

export interface Order {
  id: string;
  orderNumber?: string;
  invoiceId?: string;
  invoice_id?: string;
  date: string;
  status: 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
  paymentStatus?: 'Pending' | 'Paid' | 'Failed' | 'Refunded' | string;
  items: CartItem[];
  subtotal: number;
  discountAmount?: number;
  couponCode?: string;
  shipping: number;
  total: number;
  contactEmail?: string;
  contactPhone?: string;
  step2Phone?: string;
  isVerified?: boolean;
  customer?: {
    name?: string;
    email?: string;
    phone?: string | null;
  } | null;
  shippingAddress: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    streetAddress?: string;
    houseApartment?: string;
    landmark?: string;
    city: string;
    postalCode: string;
    province: string;
  };
  billingAddress?: {
    fullName: string;
    email?: string;
    phone: string;
    address: string;
    streetAddress?: string;
    houseApartment?: string;
    landmark?: string;
    city: string;
    postalCode?: string;
    province?: string;
    country?: string;
  };
  paymentMethod: string;
  trackingNumber?: string;
  courier?: string;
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
  updateUserProfile: (profile: Partial<UserSession>) => Promise<void>;
  orders: Order[];
  placeOrder: (
    shippingDetails: any,
    paymentMethod?: string,
    billingDetails?: any,
    customItems?: CartItem[],
    discountAmount?: number,
    couponCode?: string
  ) => Promise<Order>;

  // Wishlist
  wishlist: Product[];
  fetchWishlist: () => Promise<void>;
  toggleWishlist: (product: Product) => Promise<boolean>;
  isInWishlist: (productId: string) => boolean;

  // Toast Notifications
  toasts: ToastNotification[];
  addToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  removeToast: (id: string) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  // Catalog Products & Categories (Strictly fetched from Neon DB / API)
  products: [],
  categories: [],
  isCatalogLoading: true,

  fetchCatalog: async () => {
    try {
      set({ isCatalogLoading: true });
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/products?limit=100').then((r) => r.json()).catch(() => null),
        fetch('/api/categories').then((r) => r.json()).catch(() => null),
      ]);

      const rawProducts = Array.isArray(prodRes?.data?.products)
        ? prodRes.data.products
        : (Array.isArray(prodRes?.data) ? prodRes.data : []);

      if (rawProducts.length > 0) {
        const mappedProducts: Product[] = rawProducts.map((p: any) => {
          const price = Number(p.price || 0);
          const comparePrice = p.compare_price ? Number(p.compare_price) : price;
          const discountPercent = comparePrice > price ? Math.round(((comparePrice - price) / comparePrice) * 100) : 0;
          const firstImage = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : (p.image || p.imageUrl || '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg');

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

          return {
            id: String(p.id),
            name: p.name,
            title: p.name,
            slug: p.slug,
            price,
            discountedPrice: price,
            originalPrice: comparePrice,
            discountPercent,
            discountPercentage: discountPercent,
            category: p.category_name || p.category || 'Kitchen & Dining',
            categoryId: String(p.category_id || p.categoryId || '1'),
            brand: p.brand || 'SF Crockery',
            origin: p.origin || 'Imported',
            dishwasher_safe: p.dishwasher_safe !== undefined ? Boolean(p.dishwasher_safe) : true,
            microwave_safe: p.microwave_safe !== undefined ? Boolean(p.microwave_safe) : true,
            care_instructions: p.care_instructions || '',
            key_highlights: highlights,
            short_description: p.short_description || p.description || '',
            imageUrl: firstImage,
            image: firstImage,
            images: Array.isArray(p.images) && p.images.length > 0 ? p.images : [firstImage],
            description: p.description || p.short_description || '',
            material: p.material || '',
            stockQuantity: Number(p.stock_quantity || 0),
            rating: Number(p.rating || 0),
            ratingCount: Number(p.reviews_count || 0),
            soldCount: Number(p.sold_count || 0),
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
        const mappedOrders: Order[] = data.data.map((o: any) => {
          const rawStatus = (o.status || 'pending').toLowerCase();
          const normalizedStatus: Order['status'] =
            rawStatus === 'delivered' ? 'Delivered' :
            rawStatus === 'shipped' ? 'Shipped' :
            rawStatus === 'processing' ? 'Processing' :
            rawStatus === 'cancelled' ? 'Cancelled' : 'Pending';

          const rawPayStatus = (o.payment_status || (o.payment_method === 'Cash on Delivery' ? 'Pending' : 'Paid'));

          return {
            id: o.order_number || String(o.id),
            orderNumber: o.order_number || String(o.id),
            invoiceId: o.invoice_id || o.invoiceId || `INV-${String(o.order_number || o.id).replace(/^S(?:FC|MC)-/i, '')}`,
            date: o.created_at ? new Date(o.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent',
            status: normalizedStatus,
            paymentStatus: rawPayStatus,
            items: Array.isArray(o.items) ? o.items.map((it: any) => ({
              product: {
                id: String(it.productId || it.product_id || it.id || '1'),
                name: it.name || it.product_name || 'Crockery Item',
                title: it.name || it.product_name || 'Crockery Item',
                price: Number(it.price || 0),
                discountedPrice: Number(it.price || 0),
                originalPrice: Number(it.price || 0),
                discountPercent: 0,
                discountPercentage: 0,
                category: it.category_name || it.category || 'Kitchen & Dining',
                categoryId: '1',
                brand: 'SF Crockery',
                imageUrl: it.image || it.imageUrl || it.product_image || '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg',
                image: it.image || it.imageUrl || it.product_image || '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg',
                images: [it.image || it.imageUrl || it.product_image || '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg'],
                description: '',
                material: '',
                stockQuantity: Number(it.stock_quantity ?? 0),
                rating: Number(it.rating ?? 0),
                ratingCount: Number(it.reviews_count ?? 0),
                soldCount: Number(it.sold_count ?? 0),
                isFeatured: false,
                isBestseller: false,
                isSoldOut: Number(it.stock_quantity ?? 0) <= 0,
              },
              quantity: Number(it.quantity || 1),
            })) : [],
            subtotal: toFiniteNumber(o.subtotal ?? o.total_amount, 0),
            discountAmount: toFiniteNumber(o.discount_amount ?? o.discountAmount, 0),
            couponCode: o.coupon_code || o.couponCode || '',
            shipping: toFiniteNumber(o.shipping_fee ?? o.shippingFee ?? o.shipping, 0),
            total: toFiniteNumber(o.total_amount ?? o.totalAmount ?? o.total, 0),
            contactEmail: o.contact_email || o.shipping_address?.email,
            contactPhone: o.contact_phone,
            step2Phone: o.step2_phone || o.shipping_address?.phone,
            isVerified: o.is_verified !== false,
            customer: o.customer || null,
            shippingAddress: typeof o.shipping_address === 'string' ? JSON.parse(o.shipping_address) : (o.shipping_address || {}),
            billingAddress: typeof o.billing_address === 'string' ? JSON.parse(o.billing_address) : (o.billing_address || null),
            paymentMethod: o.payment_method || 'Cash on Delivery',
            trackingNumber: o.tracking_id || o.tracking_number || o.trackingId || undefined,
            courier: o.courier || 'TCS Express',
          };
        });
        set({ orders: mappedOrders });
      }
    } catch (_) {}
  },

  // Cart Initial State: Synchronized with localStorage
  cart: (() => {
    try {
      const stored = localStorage.getItem('sm_cart');
      if (stored) return JSON.parse(stored);
    } catch {}
    return [];
  })(),
  isCartOpen: false,

  addToCart: (product, quantity = 1) => {
    const availableStock = typeof product.stockQuantity === 'number' ? product.stockQuantity : 999;

    // Guard: Prevent adding if completely out of stock
    if (availableStock <= 0) {
      const toastId = 'toast-out-' + Date.now();
      const errorToast: ToastNotification = {
        id: toastId,
        message: 'You are out of stock',
        type: 'error',
      };
      set((state) => ({ toasts: [...state.toasts, errorToast] }));
      setTimeout(() => {
        get().removeToast(toastId);
      }, 3500);
      return;
    }

    set((state) => {
      const existingIndex = state.cart.findIndex((item) => item.product.id === product.id);
      const currentQty = existingIndex > -1 ? state.cart[existingIndex].quantity : 0;

      // If cart already holds full available stock, block and alert without mutating cart
      if (currentQty >= availableStock) {
        const toastId = 'toast-out-' + Date.now();
        const outToast: ToastNotification = {
          id: toastId,
          message: `You are out of stock — Maximum stock (${availableStock}) already in cart.`,
          type: 'error',
        };
        setTimeout(() => {
          get().removeToast(toastId);
        }, 3500);
        return {
          toasts: [...state.toasts, outToast],
        };
      }

      let updatedCart: CartItem[];
      let targetQty = currentQty + quantity;
      let capped = false;

      if (targetQty > availableStock) {
        targetQty = availableStock;
        capped = true;
      }

      if (existingIndex > -1) {
        updatedCart = [...state.cart];
        updatedCart[existingIndex] = { ...updatedCart[existingIndex], quantity: targetQty };
      } else {
        updatedCart = [...state.cart, { product, quantity: targetQty }];
      }

      try {
        localStorage.setItem('sm_cart', JSON.stringify(updatedCart));
      } catch {}

      const toastId = 'toast-' + Date.now();
      const newToast: ToastNotification = {
        id: toastId,
        message: capped
          ? `You are out of stock — Maximum available stock (${availableStock}) reached for ${product.title || product.name}!`
          : `${product.title || product.name} added to cart!`,
        type: capped ? 'error' : 'success',
      };

      setTimeout(() => {
        get().removeToast(toastId);
      }, 3500);

      return {
        cart: updatedCart,
        toasts: [...state.toasts, newToast],
      };
    });
  },

  removeFromCart: (productId) => {
    set((state) => {
      const updatedCart = state.cart.filter((item) => item.product.id !== productId);
      try {
        localStorage.setItem('sm_cart', JSON.stringify(updatedCart));
      } catch {}
      return { cart: updatedCart };
    });
  },

  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }
    set((state) => {
      const item = state.cart.find((i) => i.product.id === productId);
      const availableStock = item && typeof item.product.stockQuantity === 'number' ? item.product.stockQuantity : 999;
      let finalQty = quantity;
      let capped = false;

      if (finalQty > availableStock) {
        finalQty = Math.max(1, availableStock);
        capped = true;
      }

      const updatedCart = state.cart.map((i) =>
        i.product.id === productId ? { ...i, quantity: finalQty } : i
      );
      try {
        localStorage.setItem('sm_cart', JSON.stringify(updatedCart));
      } catch {}

      let newToasts = state.toasts;
      if (capped) {
        const toastId = 'toast-cap-' + Date.now();
        newToasts = [
          ...state.toasts,
          {
            id: toastId,
            message: `You are out of stock — Maximum available stock (${availableStock}) reached!`,
            type: 'error',
          },
        ];
        setTimeout(() => get().removeToast(toastId), 3000);
      }

      return { cart: updatedCart, toasts: newToasts };
    });
  },

  clearCart: () => {
    try {
      localStorage.removeItem('sm_cart');
    } catch {}
    set({ cart: [] });
  },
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
  priceRange: [0, 0],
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
      priceRange: [0, 0],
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

  updateUserProfile: async (profile) => {
    try {
      const token = localStorage.getItem('customer_token');
      if (token) {
        await fetch('/api/auth/profile', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            fullName: profile.name,
            phone: profile.phone,
            address: profile.address,
            city: profile.city,
          }),
        });
      }
    } catch (err) {
      console.warn('Profile sync notice:', err);
    }

    set((state) => {
      const updated = state.user ? { ...state.user, ...profile } : null;
      if (updated) {
        localStorage.setItem('customer_user', JSON.stringify(updated));
      }
      return { user: updated };
    });
  },

  // Real Orders List: Empty by default
  orders: [],

  placeOrder: async (
    shippingDetails,
    paymentMethod = 'Cash on Delivery',
    billingDetails?: any,
    customItems?: CartItem[],
    discountAmount = 0,
    couponCode = ''
  ) => {
    const state = get();
    const effectiveItems = customItems && customItems.length > 0 ? customItems : state.cart;
    const subtotal = effectiveItems.reduce((acc, it) => acc + it.product.discountedPrice * it.quantity, 0);
    const shipping = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : STANDARD_DELIVERY_FEE;
    const total = Math.max(0, subtotal - discountAmount + shipping);
    let orderId = 'SFC-' + Math.floor(10000 + Math.random() * 90000);

    const formattedShipping = {
      fullName: shippingDetails.fullName || shippingDetails.full_name || 'Customer',
      full_name: shippingDetails.fullName || shippingDetails.full_name || 'Customer',
      email: shippingDetails.email || '',
      phone: shippingDetails.phone || '',
      address: shippingDetails.address || '',
      streetAddress: shippingDetails.streetAddress || shippingDetails.street_address || shippingDetails.address || '',
      houseApartment: shippingDetails.houseApartment || shippingDetails.house_apartment || '',
      landmark: shippingDetails.landmark || '',
      city: shippingDetails.city || '',
      postalCode: shippingDetails.postalCode || shippingDetails.postal_code || '',
      postal_code: shippingDetails.postalCode || shippingDetails.postal_code || '',
      province: shippingDetails.province || '',
    };

    const hasExplicitBilling = Boolean(
      billingDetails &&
      (billingDetails.fullName || billingDetails.streetAddress || billingDetails.address)
    );
    const bSource = hasExplicitBilling ? billingDetails : formattedShipping;
    const formattedBilling = {
      fullName: bSource.fullName || bSource.full_name || '',
      full_name: bSource.fullName || bSource.full_name || '',
      email: bSource.email || formattedShipping.email,
      phone: bSource.phone || '',
      address: bSource.address || '',
      streetAddress: bSource.streetAddress || bSource.street_address || bSource.address || '',
      houseApartment: bSource.houseApartment || bSource.house_apartment || '',
      landmark: bSource.landmark || '',
      city: bSource.city || '',
      postalCode: bSource.postalCode || bSource.postal_code || '',
      postal_code: bSource.postalCode || bSource.postal_code || '',
      province: bSource.province || '',
      country: bSource.country || 'Pakistan',
    };

    const defaultInvoiceId = `INV-${orderId.replace(/^S(?:FC|MC)-/i, '')}`;

    let confirmedOrder: Order = {
      id: orderId,
      orderNumber: orderId,
      invoiceId: defaultInvoiceId,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      status: 'Pending',
      paymentStatus: 'Pending',
      items: [...effectiveItems],
      subtotal,
      discountAmount,
      couponCode,
      shipping,
      total,
      contactEmail: (shippingDetails as any).contactEmail || formattedShipping.email,
      contactPhone: (shippingDetails as any).contactPhone || formattedShipping.phone,
      step2Phone: formattedShipping.phone,
      isVerified: (shippingDetails as any).isVerified !== false,
      customer: state.user ? { name: state.user.name, email: state.user.email, phone: state.user.phone } : null,
      shippingAddress: formattedShipping,
      billingAddress: formattedBilling,
      paymentMethod,
      trackingNumber: undefined,
      courier: 'TCS Express',
    };

    try {
      const token = localStorage.getItem('customer_token');
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          items: effectiveItems.map((c) => ({
            productId: c.product.id,
            name: c.product.title || c.product.name,
            category: c.product.category || 'Crockery',
            price: c.product.discountedPrice,
            quantity: c.quantity,
            image: c.product.imageUrl || (c.product as any).images?.[0] || '',
          })),
          shippingAddress: formattedShipping,
          billingAddress: formattedBilling,
          contactEmail: (shippingDetails as any).contactEmail || formattedShipping.email,
          contactPhone: (shippingDetails as any).contactPhone || formattedShipping.phone,
          isVerified: (shippingDetails as any).isVerified !== false,
          paymentMethod,
          discountAmount,
          couponCode,
        }),
      });

      const data = await response.json();
      if (data?.success && data?.data) {
        const d = data.data;
        confirmedOrder = {
          id: d.order_number || String(d.id) || orderId,
          orderNumber: d.order_number || orderId,
          invoiceId: d.invoice_id || d.invoiceId || defaultInvoiceId,
          date: d.created_at ? new Date(d.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Just now',
          status: 'Pending',
          paymentStatus: d.payment_status || 'Pending',
          items: [...effectiveItems],
          subtotal: toFiniteNumber(d.subtotal, subtotal),
          discountAmount: toFiniteNumber(d.discount_amount ?? d.discountAmount, discountAmount),
          couponCode: d.coupon_code || couponCode,
          shipping: toFiniteNumber(d.shipping_fee ?? d.shippingFee ?? d.shipping, shipping),
          total: toFiniteNumber(d.total_amount ?? d.totalAmount ?? d.total, total),
          contactEmail: d.contact_email || (shippingDetails as any).contactEmail || formattedShipping.email,
          contactPhone: d.contact_phone || (shippingDetails as any).contactPhone || formattedShipping.phone,
          step2Phone: d.step2_phone || formattedShipping.phone,
          isVerified: d.is_verified !== false,
          customer: d.customer || (state.user ? { name: state.user.name, email: state.user.email, phone: state.user.phone } : null),
          shippingAddress: formattedShipping,
          billingAddress: formattedBilling,
          paymentMethod: d.payment_method || paymentMethod,
          trackingNumber: d.tracking_id || d.tracking_number || undefined,
          courier: d.courier || 'TCS Express',
        };
      }
    } catch (err) {
      console.warn('Direct order API notice:', err);
    }

    // Only clear cart if this was an actual cart order (NOT a Buy Now direct purchase)
    if (!customItems || customItems.length === 0) {
      try {
        localStorage.removeItem('sm_cart');
      } catch {}
      set((s) => ({
        orders: [confirmedOrder, ...s.orders],
        cart: [],
      }));
    } else {
      set((s) => ({
        orders: [confirmedOrder, ...s.orders],
      }));
    }

    return confirmedOrder;
  },

  // Wishlist: Clean empty wishlist by default (persisted via DB for authenticated users)
  wishlist: [],

  fetchWishlist: async () => {
    try {
      const token = localStorage.getItem('customer_token');
      if (!token) return;
      const res = await fetch('/api/wishlist', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data?.data)) {
        const items = data.data.map((item: any) => {
          const p = item.product || {};
          const price = Number(p.price || 0);
          const comparePrice = p.compare_price ? Number(p.compare_price) : price;
          const firstImage = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg';
          return {
            id: String(p.id || item.product_id),
            name: p.name || 'Crockery Item',
            title: p.name || 'Crockery Item',
            slug: p.slug || '',
            price,
            discountedPrice: price,
            originalPrice: comparePrice,
            discountPercent: 0,
            discountPercentage: 0,
            category: 'Kitchen & Dining',
            categoryId: '1',
            brand: 'SF Crockery',
            imageUrl: firstImage,
            image: firstImage,
            images: [firstImage],
            description: '',
            material: '',
            stockQuantity: Number(p.stock_quantity ?? 0),
            rating: Number(p.rating ?? 0),
            ratingCount: Number(p.reviews_count ?? 0),
            soldCount: Number(p.sold_count ?? 0),
            isFeatured: false,
            isBestseller: false,
            isSoldOut: Number(p.stock_quantity ?? 0) <= 0,
          };
        });
        set({ wishlist: items });
      }
    } catch (_) {}
  },

  toggleWishlist: async (product) => {
    const token = localStorage.getItem('customer_token');
    if (!token) {
      get().addToast('Please sign in to save items to your Wishlist.', 'error');
      return false;
    }

    const state = get();
    const exists = state.wishlist.some((p) => String(p.id) === String(product.id));

    try {
      if (exists) {
        // Remove
        await fetch(`/api/wishlist/${product.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        set((s) => ({
          wishlist: s.wishlist.filter((p) => String(p.id) !== String(product.id)),
        }));
        get().addToast(`${product.title || product.name} removed from Wishlist`, 'info');
      } else {
        // Add
        await fetch('/api/wishlist', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ product_id: product.id }),
        });
        set((s) => ({
          wishlist: [...s.wishlist, product],
        }));
        get().addToast(`${product.title || product.name} saved to Wishlist!`, 'success');
      }
      return true;
    } catch (err) {
      console.warn('Wishlist action notice:', err);
      return false;
    }
  },

  isInWishlist: (productId) => {
    return get().wishlist.some((p) => String(p.id) === String(productId));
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
