import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Storefront components & pages
import { MainLayout } from './components/MainLayout.tsx';
import { HomePage } from './pages/HomePage.jsx';
import { ProductDetailsPage } from './pages/ProductDetailsPage.jsx';
import { CheckoutPage } from './pages/CheckoutPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { SearchResultsPage } from './pages/SearchResultsPage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { ReturnRefundPage } from './pages/ReturnRefundPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { TrackOrderPage } from './pages/TrackOrderPage.jsx';
import { OrderDetailPage } from './pages/OrderDetailPage.jsx';

// Admin Panel components, layouts & pages
import { AdminLoginPage } from './admin/pages/AdminLoginPage.jsx';
import { AdminProtectedRoute } from './admin/layouts/AdminProtectedRoute.jsx';
import { AdminLayout } from './admin/layouts/AdminLayout.jsx';
import { Dashboard } from './admin/pages/Dashboard.jsx';
import { ProductList } from './admin/pages/products/ProductList.jsx';
import { ProductFormPage } from './admin/pages/products/ProductFormPage.jsx';
import { CategoryList } from './admin/pages/categories/CategoryList.jsx';
import { CategoryFormPage } from './admin/pages/categories/CategoryFormPage.jsx';
import { OrderList } from './admin/pages/orders/OrderList.jsx';
import { OrderDetails } from './admin/pages/orders/OrderDetails.jsx';
import { CustomerList } from './admin/pages/customers/CustomerList.jsx';
import { CustomerDetails } from './admin/pages/customers/CustomerDetails.jsx';
import { ReviewList } from './admin/pages/reviews/ReviewList.jsx';
import { MessageList } from './admin/pages/messages/MessageList.jsx';
import { CouponList } from './admin/pages/coupons/CouponList.jsx';
import { CouponFormPage } from './admin/pages/coupons/CouponFormPage.jsx';
import { NotificationList } from './admin/pages/notifications/NotificationList.jsx';
import { NotificationFormPage } from './admin/pages/notifications/NotificationFormPage.jsx';
import { BroadcastFormPage } from './admin/pages/notifications/BroadcastFormPage.jsx';
import { SettingsPage } from './admin/pages/settings/SettingsPage.jsx';
import { AdminProfile } from './admin/pages/settings/AdminProfile.jsx';

import { useStore } from './store/useStore.ts';

// Scroll to top on route navigation
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
};

export default function App() {
  const fetchCatalog = useStore((s) => s.fetchCatalog);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);
  return (
    <BrowserRouter>
      <ScrollToTop />
      {/* Toast Notification Container */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            fontSize: '13px',
            borderRadius: '10px',
            background: '#0F172A',
            color: '#fff',
          },
        }}
      />

      <Routes>
        {/* ========================================================================= */}
        {/* ADMIN PANEL ROUTES (Completely separated with AdminLayout & Auth Guards)   */}
        {/* ========================================================================= */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

        {/* Protected Admin Console Routes */}
        <Route
          path="/admin/*"
          element={
            <AdminProtectedRoute>
              <AdminLayout>
                <Routes>
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="products" element={<ProductList />} />
                  <Route path="products/new" element={<ProductFormPage />} />
                  <Route path="products/add" element={<ProductFormPage />} />
                  <Route path="products/edit/:id" element={<ProductFormPage />} />
                  <Route path="categories" element={<CategoryList />} />
                  <Route path="categories/new" element={<CategoryFormPage />} />
                  <Route path="categories/add" element={<CategoryFormPage />} />
                  <Route path="categories/edit/:id" element={<CategoryFormPage />} />
                  <Route path="orders" element={<OrderList />} />
                  <Route path="orders/pending" element={<OrderList defaultStatus="pending" />} />
                  <Route path="orders/:id" element={<OrderDetails />} />
                  <Route path="customers" element={<CustomerList />} />
                  <Route path="customers/:id" element={<CustomerDetails />} />
                  <Route path="reviews" element={<ReviewList />} />
                  <Route path="messages" element={<MessageList />} />
                  <Route path="coupons" element={<CouponList />} />
                  <Route path="coupons/new" element={<CouponFormPage />} />
                  <Route path="coupons/add" element={<CouponFormPage />} />
                  <Route path="coupons/edit/:id" element={<CouponFormPage />} />
                  <Route path="notifications" element={<NotificationList />} />
                  <Route path="notifications/new" element={<BroadcastFormPage />} />
                  <Route path="notifications/add" element={<BroadcastFormPage />} />
                  <Route path="notifications/broadcast" element={<BroadcastFormPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="settings/profile" element={<AdminProfile />} />
                  <Route path="profile" element={<AdminProfile />} />
                  <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                </Routes>
              </AdminLayout>
            </AdminProtectedRoute>
          }
        />

        {/* ========================================================================= */}
        {/* STOREFRONT CUSTOMER ROUTES (Wrapped in MainLayout)                        */}
        {/* ========================================================================= */}
        <Route
          path="/*"
          element={
            <MainLayout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/product/:slug" element={<ProductDetailsPage />} />
                <Route path="/product/:id" element={<ProductDetailsPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/account" element={<DashboardPage />} />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/return-refund" element={<ReturnRefundPage />} />
                <Route path="/track-order" element={<TrackOrderPage />} />
                <Route path="/order/:id" element={<OrderDetailPage />} />
                <Route path="/orders/:id" element={<OrderDetailPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="*" element={<HomePage />} />
              </Routes>
            </MainLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
