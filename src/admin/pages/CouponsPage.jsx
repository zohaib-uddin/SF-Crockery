import React from 'react';
import { Link } from 'react-router-dom';
import { FiTag } from 'react-icons/fi';

export const CouponsPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Coupons & Discounts
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Create and manage promotional discount codes for weddings, Eid sales, and new customer incentives.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <FiTag className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Promotions Engine</h3>
        <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mt-1 mb-6">
          Pre-connected to `/api/coupons` with validation dates, percentage discount calculations, and active toggles.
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

export default CouponsPage;
