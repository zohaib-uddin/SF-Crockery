import React from 'react';
import { Link } from 'react-router-dom';
import { FiGrid } from 'react-icons/fi';

export const CategoriesPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          Category Hierarchy
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Manage dinnerware collections, cookware, food storage, and dining accessories.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
          <FiGrid className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Categories Management</h3>
        <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mt-1 mb-6">
          Pre-connected to `/api/categories` with image icon uploads and display order sequencing.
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

export default CategoriesPage;
