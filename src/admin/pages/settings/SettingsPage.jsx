import React from 'react';
import {
  FiSettings,
  FiShield,
  FiUser,
  FiMail,
  FiPhone,
  FiCheckCircle,
  FiShoppingBag,
} from 'react-icons/fi';
import { useAdminAuth } from '../../hooks/useAdminAuth.js';

export const SettingsPage = () => {
  const { admin } = useAdminAuth();

  const adminName = admin?.name || admin?.full_name || admin?.fullName || 'Super Admin';
  const adminEmail = admin?.email || 'Not available';
  const adminPhone = admin?.phone || 'Not provided';
  const adminRole = admin?.role === 'admin' ? 'Super Admin / Store Administrator' : admin?.role || 'Administrator';

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <FiSettings className="w-6 h-6 text-slate-700" />
          Store & Admin Overview
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Core storefront identity and active administrator session details.
        </p>
      </div>

      {/* Store Overview Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <FiShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Store Identity</h2>
              <p className="text-xs text-slate-500">Registered storefront brand</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <FiCheckCircle className="w-3.5 h-3.5" />
            Active
          </span>
        </div>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70">
          <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            Store Name
          </span>
          <p className="text-lg font-extrabold text-slate-900 mt-1">SF Crockery</p>
        </div>
      </div>

      {/* Logged-In Admin Account Overview */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-base">
              {adminName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Logged-in Administrator Account</h2>
              <p className="text-xs text-slate-500">Live authenticated profile details</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <FiShield className="w-3.5 h-3.5" />
            Verified Session
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <FiUser className="w-3.5 h-3.5" />
              Name
            </span>
            <p className="text-sm font-bold text-slate-900">{adminName}</p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <FiMail className="w-3.5 h-3.5" />
              Email
            </span>
            <p className="text-sm font-semibold text-slate-900 break-all">{adminEmail}</p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <FiShield className="w-3.5 h-3.5" />
              Role
            </span>
            <p className="text-sm font-bold text-slate-900">{adminRole}</p>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/70 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <FiPhone className="w-3.5 h-3.5" />
              Phone
            </span>
            <p className="text-sm font-semibold text-slate-900">{adminPhone}</p>
          </div>

          <div className="sm:col-span-2 p-4 bg-emerald-50/60 rounded-xl border border-emerald-200/80 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700 block">
                Account Status
              </span>
              <p className="text-sm font-bold text-emerald-900 mt-0.5">Active &amp; Authenticated</p>
            </div>
            <FiCheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
