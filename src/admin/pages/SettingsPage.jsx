import React from 'react';
import { Link } from 'react-router-dom';
import { FiSettings, FiCheckCircle } from 'react-icons/fi';
import { useAdminAuth } from '../hooks/useAdminAuth.js';

export const SettingsPage = () => {
  const { admin } = useAdminAuth();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          System & Store Settings
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Configure administrative accounts, store metadata, and operational parameters.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-blue-600/30">
            {admin?.fullName ? admin.fullName.charAt(0) : 'A'}
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">{admin?.fullName || 'Store Administrator'}</h3>
            <p className="text-xs text-slate-400">{admin?.email}</p>
            <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-emerald-600">
              <FiCheckCircle className="w-3.5 h-3.5" />
              Verified Administrator Account
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-medium">Store Currency</span>
            <p className="font-bold text-slate-900 text-sm mt-0.5">PKR (Pakistani Rupee)</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-medium">Free Shipping Threshold</span>
            <p className="font-bold text-slate-900 text-sm mt-0.5">PKR 5,000</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-medium">API Server Status</span>
            <p className="font-bold text-emerald-600 text-sm mt-0.5">Connected (v1.0.0)</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-medium">Swagger Documentation</span>
            <a
              href="/api-docs"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-blue-600 hover:text-blue-700 text-sm mt-0.5 block underline"
            >
              Open API Explorer &rarr;
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
