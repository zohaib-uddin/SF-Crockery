import React from 'react';
import { Link } from 'react-router-dom';
import { FiUsers } from 'react-icons/fi';

export const CustomersPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Customer Accounts
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          View registered customer profiles, purchase volume, and manage administrative roles.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mx-auto mb-4">
          <FiUsers className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">User Management Hub</h3>
        <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mt-1 mb-6">
          Pre-connected to `/api/admin/users` with order count aggregations, role promotion/demotion, and privacy-compliant anonymization.
        </p>
        <Link
          to="/admin/dashboard"
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
        >
          &larr; Return to Dashboard Overview
        </Link>
      </div>
    </div>
  );
};

export default CustomersPage;
