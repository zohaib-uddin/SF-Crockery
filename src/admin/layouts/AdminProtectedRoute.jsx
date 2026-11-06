import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAdminAuth } from '../hooks/useAdminAuth.js';

export const AdminProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading, admin } = useAdminAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4" />
        <p className="text-slate-400 text-sm font-medium tracking-wide">
          Verifying Administrator Privileges...
        </p>
      </div>
    );
  }

  // Not authenticated or non-admin role -> Redirect to /admin/login
  if (!isAuthenticated || admin?.role !== 'admin') {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children ? children : <Outlet />;
};

export default AdminProtectedRoute;
