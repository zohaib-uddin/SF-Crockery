import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiGrid,
  FiBox,
  FiShoppingBag,
  FiUsers,
  FiStar,
  FiMessageSquare,
  FiTag,
  FiSettings,
  FiLogOut,
  FiMenu,
  FiX,
  FiBell,
  FiChevronDown,
  FiChevronRight,
  FiExternalLink,
  FiSearch,
  FiCheck,
} from 'react-icons/fi';
import { useAdminAuth } from '../hooks/useAdminAuth.js';
import api from '../utils/api.js';

export const AdminLayout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { admin, logout } = useAdminAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [productsMenuOpen, setProductsMenuOpen] = useState(
    location.pathname.startsWith('/admin/products') || location.pathname.startsWith('/admin/categories')
  );
  const [ordersMenuOpen, setOrdersMenuOpen] = useState(
    location.pathname.startsWith('/admin/orders')
  );

  // Live Notifications State
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const knownNotificationIds = useRef(new Set());
  const initialLoadDone = useRef(false);

  // Web Audio API Synthesized Double-Chime ("tik-tik")
  const playChimeSound = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;

      // Tone 1 (880 Hz - High A)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, now);
      gain1.gain.setValueAtTime(0.12, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.13);

      // Tone 2 (1320 Hz - High E harmonic)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1320, now + 0.14);
      gain2.gain.setValueAtTime(0.14, now + 0.14);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.14);
      osc2.stop(now + 0.33);
    } catch (_) {}
  };

  const fetchActiveNotifications = async () => {
    try {
      const res = await api.get('/admin/notifications/all?filter=unread');
      if (res.data?.success && Array.isArray(res.data.data)) {
        const list = res.data.data.filter((n) => !n.is_read);
        setNotifications(list);
        setUnreadCount(res.data.counts?.unread ?? list.length);

        // Detect newly arrived unread notifications
        let hasNew = false;
        for (const notif of list) {
          if (!knownNotificationIds.current.has(notif.id)) {
            knownNotificationIds.current.add(notif.id);
            if (initialLoadDone.current) {
              hasNew = true;
            }
          }
        }

        if (!initialLoadDone.current) {
          initialLoadDone.current = true;
        } else if (hasNew) {
          playChimeSound();
        }
      }
    } catch (_) {}
  };

  const getNotificationTargetLink = (notif) => {
    if (notif?.link) return notif.link;
    if (notif?.type === 'low_stock' || notif?.type === 'out_of_stock') return '/admin/products';
    if (notif?.type === 'coupon_expiring' || notif?.type === 'coupon_expired') return '/admin/coupons';
    if (notif?.type === 'contact_message') return '/admin/messages';
    if (notif?.type === 'review_created') return '/admin/reviews';
    if (notif?.type === 'user_registration') return notif.user_id ? `/admin/customers/${notif.user_id}` : '/admin/customers';
    if (notif?.type === 'order_placement') return '/admin/orders';
    return '/admin/notifications';
  };

  const handleNotificationClick = async (notif) => {
    const targetLink = getNotificationTargetLink(notif);
    if (!notif.is_read) {
      setNotifications((prev) => prev.filter((n) => n.id !== notif.id));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await api.put(`/notifications/${notif.id}/toggle`, { is_read: true });
        window.dispatchEvent(new CustomEvent('admin-notifications-updated'));
      } catch (_) {}
    }
    setNotificationsOpen(false);
    navigate(targetLink);
  };

  const handleToggleReadInHeader = async (e, id, isRead) => {
    e.stopPropagation();
    const targetRead = !isRead;
    if (targetRead) {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    try {
      await api.put(`/notifications/${id}/toggle`, { is_read: targetRead });
      window.dispatchEvent(new CustomEvent('admin-notifications-updated'));
      fetchActiveNotifications();
    } catch (_) {
      fetchActiveNotifications();
    }
  };

  useEffect(() => {
    fetchActiveNotifications();
    const handleSync = () => fetchActiveNotifications();
    window.addEventListener('admin-notifications-updated', handleSync);
    const interval = setInterval(fetchActiveNotifications, 8000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('admin-notifications-updated', handleSync);
    };
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
    setProfileDropdownOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setProfileDropdownOpen(false);
    setLogoutModalOpen(true);
  };

  const confirmLogout = () => {
    setLogoutModalOpen(false);
    logout();
    toast.success('Successfully logged out from administrative console.');
    navigate('/admin/login');
  };

  // Compute page title & breadcrumbs
  const getPageDetails = () => {
    const path = location.pathname;
    if (path === '/admin/dashboard' || path === '/admin') {
      return { title: 'Dashboard Overview', breadcrumb: 'Admin / Dashboard' };
    }
    if (path.startsWith('/admin/products/new')) {
      return { title: 'Add New Product', breadcrumb: 'Admin / Products / New' };
    }
    if (path.startsWith('/admin/products')) {
      return { title: 'Product Catalog Management', breadcrumb: 'Admin / Products' };
    }
    if (path.startsWith('/admin/categories')) {
      return { title: 'Category Classification', breadcrumb: 'Admin / Categories' };
    }
    if (path.startsWith('/admin/orders/pending')) {
      return { title: 'Pending Fulfillment Orders', breadcrumb: 'Admin / Orders / Pending' };
    }
    if (path.startsWith('/admin/orders/') && path !== '/admin/orders') {
      return { title: 'Order Invoice & Details', breadcrumb: 'Admin / Orders / Details' };
    }
    if (path.startsWith('/admin/orders')) {
      return { title: 'Orders & Shipments', breadcrumb: 'Admin / Orders' };
    }
    if (path.startsWith('/admin/customers/') && path !== '/admin/customers') {
      return { title: 'Customer Profile & History', breadcrumb: 'Admin / Customers / Profile' };
    }
    if (path.startsWith('/admin/customers')) {
      return { title: 'Customer Base Management', breadcrumb: 'Admin / Customers' };
    }
    if (path.startsWith('/admin/reviews')) {
      return { title: 'Product Reviews Moderation', breadcrumb: 'Admin / Reviews' };
    }
    if (path.startsWith('/admin/messages')) {
      return { title: 'Contact Inquiries & Support', breadcrumb: 'Admin / Messages' };
    }
    if (path.startsWith('/admin/coupons/new') || path.startsWith('/admin/coupons/add')) {
      return { title: 'Create Promotional Coupon', breadcrumb: 'Admin / Coupons / New' };
    }
    if (path.startsWith('/admin/coupons/edit')) {
      return { title: 'Edit Promotional Coupon', breadcrumb: 'Admin / Coupons / Edit' };
    }
    if (path.startsWith('/admin/coupons')) {
      return { title: 'Promotional Coupons & Deals', breadcrumb: 'Admin / Coupons' };
    }
    if (path.startsWith('/admin/notifications/add') || path.startsWith('/admin/notifications/new')) {
      return { title: 'Dispatch Broadcast Notification', breadcrumb: 'Admin / Notifications / New' };
    }
    if (path.startsWith('/admin/notifications')) {
      return { title: 'Broadcasts & Announcements', breadcrumb: 'Admin / Notifications' };
    }
    if (path.startsWith('/admin/profile') || path.startsWith('/admin/settings/profile')) {
      return { title: 'Administrator Account Profile', breadcrumb: 'Admin / Profile' };
    }
    if (path.startsWith('/admin/settings')) {
      return { title: 'System & Store Settings', breadcrumb: 'Admin / Settings' };
    }
    return { title: 'Admin Console', breadcrumb: 'Admin' };
  };

  const { title, breadcrumb } = getPageDetails();

  const isNavActive = (path, exact = false) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800 antialiased">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Fixed Left Sidebar (250px) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Top Logo / Branding */}
        <div>
          <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
            <Link to="/admin/dashboard" className="flex items-center gap-3 group">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-600/30 text-white font-serif font-black text-lg group-hover:scale-105 transition-transform">
                SM
              </div>
              <div>
                <span className="font-serif font-bold text-slate-900 text-base tracking-tight block">
                  SM Crockery
                </span>
                <span className="text-[10px] font-semibold text-blue-600 uppercase tracking-widest block">
                  Admin Panel
                </span>
              </div>
            </Link>

            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <FiX className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-180px)]">
            {/* Dashboard Overview */}
            <Link
              to="/admin/dashboard"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isNavActive('/admin/dashboard', true)
                  ? 'bg-blue-50 text-blue-600 font-semibold border-r-4 border-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FiGrid className="w-4 h-4 shrink-0" />
              <span>Dashboard</span>
            </Link>

            {/* Products (Dropdown) */}
            <div>
              <button
                type="button"
                onClick={() => setProductsMenuOpen(!productsMenuOpen)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isNavActive('/admin/products') || isNavActive('/admin/categories')
                    ? 'text-blue-600 font-semibold bg-blue-50/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FiBox className="w-4 h-4 shrink-0" />
                  <span>Products</span>
                </div>
                {productsMenuOpen ? (
                  <FiChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <FiChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {productsMenuOpen && (
                <div className="pl-9 pr-2 py-1 space-y-0.5 text-xs">
                  <Link
                    to="/admin/products"
                    className={`block py-1.5 px-2 rounded-lg transition-colors ${
                      location.pathname === '/admin/products'
                        ? 'text-blue-600 font-semibold bg-blue-50'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All Products
                  </Link>
                  <Link
                    to="/admin/products/new"
                    className={`block py-1.5 px-2 rounded-lg transition-colors ${
                      location.pathname === '/admin/products/new'
                        ? 'text-blue-600 font-semibold bg-blue-50'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Add Product
                  </Link>
                  <Link
                    to="/admin/categories"
                    className={`block py-1.5 px-2 rounded-lg transition-colors ${
                      location.pathname === '/admin/categories'
                        ? 'text-blue-600 font-semibold bg-blue-50'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Categories
                  </Link>
                </div>
              )}
            </div>

            {/* Orders (Dropdown) */}
            <div>
              <button
                type="button"
                onClick={() => setOrdersMenuOpen(!ordersMenuOpen)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isNavActive('/admin/orders')
                    ? 'text-blue-600 font-semibold bg-blue-50/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FiShoppingBag className="w-4 h-4 shrink-0" />
                  <span>Orders</span>
                </div>
                {ordersMenuOpen ? (
                  <FiChevronDown className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <FiChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {ordersMenuOpen && (
                <div className="pl-9 pr-2 py-1 space-y-0.5 text-xs">
                  <Link
                    to="/admin/orders"
                    className={`block py-1.5 px-2 rounded-lg transition-colors ${
                      location.pathname === '/admin/orders'
                        ? 'text-blue-600 font-semibold bg-blue-50'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All Orders
                  </Link>
                  <Link
                    to="/admin/orders/pending"
                    className={`block py-1.5 px-2 rounded-lg transition-colors ${
                      location.pathname === '/admin/orders/pending'
                        ? 'text-blue-600 font-semibold bg-blue-50'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pending Orders
                  </Link>
                </div>
              )}
            </div>

            {/* Customers */}
            <Link
              to="/admin/customers"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isNavActive('/admin/customers')
                  ? 'bg-blue-50 text-blue-600 font-semibold border-r-4 border-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FiUsers className="w-4 h-4 shrink-0" />
              <span>Customers</span>
            </Link>

            {/* Reviews */}
            <Link
              to="/admin/reviews"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isNavActive('/admin/reviews')
                  ? 'bg-blue-50 text-blue-600 font-semibold border-r-4 border-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FiStar className="w-4 h-4 shrink-0" />
              <span>Reviews</span>
            </Link>

            {/* Messages */}
            <Link
              to="/admin/messages"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isNavActive('/admin/messages')
                  ? 'bg-blue-50 text-blue-600 font-semibold border-r-4 border-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FiMessageSquare className="w-4 h-4 shrink-0" />
              <span>Messages</span>
            </Link>

            {/* Coupons */}
            <Link
              to="/admin/coupons"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isNavActive('/admin/coupons')
                  ? 'bg-blue-50 text-blue-600 font-semibold border-r-4 border-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FiTag className="w-4 h-4 shrink-0" />
              <span>Coupons</span>
            </Link>

            {/* Notifications */}
            <Link
              to="/admin/notifications"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isNavActive('/admin/notifications')
                  ? 'bg-blue-50 text-blue-600 font-semibold border-r-4 border-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FiBell className="w-4 h-4 shrink-0" />
              <span>Notifications</span>
            </Link>

            {/* Settings */}
            <Link
              to="/admin/settings"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isNavActive('/admin/settings')
                  ? 'bg-blue-50 text-blue-600 font-semibold border-r-4 border-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FiSettings className="w-4 h-4 shrink-0" />
              <span>Settings</span>
            </Link>
          </nav>
        </div>

        {/* Bottom Profile Card & Logout */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-white border border-slate-100 shadow-xs mb-2">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
              {admin?.fullName ? admin.fullName.charAt(0) : 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {admin?.fullName || 'Administrator'}
              </p>
              <p className="text-[10px] text-blue-600 font-medium tracking-wide uppercase truncate">
                Super Admin
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
          >
            <FiLogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Container (Shifted 256px on Desktop) */}
      <div className="lg:pl-64 flex flex-col flex-1 min-w-0">
        {/* Fixed Top Header (64px) */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shadow-xs">
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg focus:outline-none"
            >
              <FiMenu className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                {title}
              </h1>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                {breadcrumb}
              </p>
            </div>
          </div>

          {/* Right: Actions, Storefront Link, Notifications, Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* View Storefront Link */}
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors"
            >
              <span>View Store</span>
              <FiExternalLink className="w-3.5 h-3.5" />
            </Link>

            {/* Notifications Button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg relative transition-colors cursor-pointer"
                title="Admin alerts and notifications"
              >
                <FiBell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-88 bg-white rounded-xl shadow-2xl border border-slate-200 p-4 z-50 text-xs animate-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900">Admin Alerts</span>
                    </div>
                    {unreadCount > 0 ? (
                      <span className="text-[10px] bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded-full font-bold">
                        {unreadCount} Unread
                      </span>
                    ) : (
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                        All Caught Up
                      </span>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-slate-400 space-y-1">
                      <FiBell className="w-6 h-6 mx-auto opacity-40" />
                      <p className="font-medium text-xs text-slate-600">All caught up — no unread alerts</p>
                      <p className="text-[11px] text-slate-400">
                        New orders, signups, low stock, coupon alerts, messages, and reviews will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto divide-y divide-slate-50 pr-1">
                      {notifications.slice(0, 8).map((notif) => {
                        const isRead = Boolean(notif.is_read);

                        return (
                          <div
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`p-2.5 rounded-lg transition-colors cursor-pointer hover:bg-slate-100/80 ${
                              isRead ? 'bg-slate-50/60 opacity-85' : 'bg-blue-50/40 border border-blue-100'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-slate-900 leading-snug">
                                {notif.title}
                              </p>
                              <button
                                type="button"
                                onClick={(e) => handleToggleReadInHeader(e, notif.id, isRead)}
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded border transition shrink-0 cursor-pointer ${
                                  isRead
                                    ? 'text-slate-500 border-slate-200 hover:bg-slate-200'
                                    : 'text-blue-700 bg-white border-blue-300 hover:bg-blue-50'
                                }`}
                                title={isRead ? 'Mark as Unread' : 'Mark as Read'}
                              >
                                {isRead ? 'Unread' : 'Mark Read'}
                              </button>
                            </div>

                            <p className="text-[11px] text-slate-600 line-clamp-2 mt-1 leading-normal">
                              {notif.message}
                            </p>

                            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                              <span>
                                {notif.created_at
                                  ? new Date(notif.created_at).toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : 'Just now'}
                              </span>
                              <span className="text-blue-600 font-semibold">Open →</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-100 mt-3 text-center">
                    <Link
                      to="/admin/notifications"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 transition inline-flex items-center gap-1"
                    >
                      <span>Manage All Notifications</span>
                      <FiChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition-colors focus:outline-none"
              >
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                  {admin?.fullName ? admin.fullName.charAt(0) : 'A'}
                </div>
                <span className="hidden md:block text-xs font-semibold text-slate-700">
                  {admin?.fullName?.split(' ')[0] || 'Admin'}
                </span>
                <FiChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="font-semibold text-slate-900 truncate">{admin?.fullName || 'Admin'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{admin?.email}</p>
                  </div>
                  <Link
                    to="/admin/profile"
                    className="block px-3 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    My Admin Profile
                  </Link>
                  <Link
                    to="/admin/settings"
                    className="block px-3 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Store Configuration
                  </Link>
                  <Link
                    to="/admin/dashboard"
                    className="block px-3 py-2 text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Dashboard Overview
                  </Link>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 font-medium transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 bg-slate-50 overflow-x-hidden">
          {children ? children : <Outlet />}
        </main>
      </div>

      {/* Sign Out Confirmation Modal */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <FiLogOut className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Sign Out</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Are you sure you want to sign out of the SM Crockery Admin Panel?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;
