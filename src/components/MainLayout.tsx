import React from 'react';
import { TopBanner } from './TopBanner.tsx';
import { Navbar } from './Navbar.tsx';
import { Footer } from './Footer.tsx';
import { CartSidebar } from './CartSidebar.jsx';
import { QuickViewModal } from './QuickViewModal.tsx';
import { FloatingWhatsApp } from './FloatingWhatsApp.tsx';
import { ToastContainer } from './ToastContainer.jsx';
import { ErrorBoundary } from './ErrorBoundary.jsx';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900 selection:bg-red-500 selection:text-white">
      {/* Topmost Delivery Announcement Banner */}
      <TopBanner />

      {/* Main Navbar with Search, Categories, User & Cart */}
      <Navbar />

      {/* Page Content with Error Boundary */}
      <main className="flex-1">
        <ErrorBoundary>
          {children}
        </ErrorBoundary>
      </main>

      {/* Multi-column Footer */}
      <Footer />

      {/* Global Slide-In Cart & Overlay Modals */}
      <CartSidebar />
      <QuickViewModal />
      <FloatingWhatsApp />
      <ToastContainer />
    </div>
  );
};
export default MainLayout;
