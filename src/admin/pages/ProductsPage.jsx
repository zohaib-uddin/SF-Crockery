import React from 'react';
import { Link } from 'react-router-dom';
import { FiBox, FiPlus, FiFilter, FiSearch } from 'react-icons/fi';

export const ProductsPage = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Products Catalog
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage bone china dinner sets, ceramic tableware, cookware, and glassware inventory.
          </p>
        </div>

        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors self-start sm:self-auto"
        >
          <FiPlus className="w-4 h-4" />
          <span>Add New Product</span>
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
          <FiBox className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Products Management Hub</h3>
        <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mt-1 mb-6">
          The full CRUD interface for adding products, multi-image Cloudinary uploads, and price adjustments is pre-connected to the backend APIs.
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

export default ProductsPage;
