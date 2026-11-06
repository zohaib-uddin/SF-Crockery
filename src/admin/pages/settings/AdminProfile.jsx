import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  FiUser,
  FiMail,
  FiPhone,
  FiLock,
  FiShield,
  FiSave,
  FiArrowLeft,
  FiCheckCircle,
  FiAlertCircle,
  FiKey,
} from 'react-icons/fi';
import api from '../../utils/api.js';
import { useAdminAuth } from '../../hooks/useAdminAuth.js';

export const AdminProfile = () => {
  const { admin, login } = useAdminAuth();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordWatch = watch('newPassword');

  // Load current admin profile
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await api.get('/auth/profile');
        if (res.data?.success && res.data.user) {
          const u = res.data.user;
          reset({
            fullName: u.fullName || u.full_name || '',
            email: u.email || '',
            phone: u.phone || '',
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
        } else if (admin) {
          reset({
            fullName: admin.fullName || admin.full_name || '',
            email: admin.email || '',
            phone: admin.phone || '',
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
        }
      } catch (err) {
        console.error('Failed to load admin profile:', err);
        if (admin) {
          reset({
            fullName: admin.fullName || '',
            email: admin.email || '',
            phone: admin.phone || '',
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [admin, reset]);

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const payload = {
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
      };

      if (data.newPassword && data.newPassword.trim() !== '') {
        if (!data.currentPassword) {
          toast.error('Current password is required to change your password.');
          setSubmitting(false);
          return;
        }
        if (data.newPassword !== data.confirmPassword) {
          toast.error('New password and confirm password do not match.');
          setSubmitting(false);
          return;
        }
        payload.currentPassword = data.currentPassword;
        payload.newPassword = data.newPassword;
      }

      const res = await api.put('/auth/profile', payload);

      if (res.data?.success) {
        toast.success('Admin profile updated successfully!');
        if (res.data.user && login) {
          // Update local session
          const storedToken = localStorage.getItem('sm_admin_token') || sessionStorage.getItem('sm_admin_token');
          if (storedToken) {
            login({ ...res.data.user, token: storedToken });
          }
        }
        // Clear password fields
        reset({
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
      } else {
        toast.error(res.data?.message || 'Failed to update profile.');
      }
    } catch (err) {
      console.error('Profile update error:', err);
      const msg = err.response?.data?.message || 'Server error updating profile.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="h-8 bg-slate-200 rounded w-48 animate-pulse"></div>
        <div className="h-96 bg-white border border-slate-200 rounded-xl p-8 animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-16">
      {/* Top Header & Breadcrumbs */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link to="/admin/dashboard" className="hover:text-slate-800 transition">
            Dashboard
          </Link>
          <span>/</span>
          <Link to="/admin/settings" className="hover:text-slate-800 transition">
            Settings
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-semibold">Admin Profile</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/admin/settings"
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Return to Settings"
            >
              <FiArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FiUser className="w-6 h-6 text-slate-700" />
              Administrator Account Profile
            </h1>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <FiShield className="w-3.5 h-3.5" />
            Super Administrator
          </span>
        </div>
      </div>

      {/* Main Centered Profile Form Card */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Details Section */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Personal Information</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Update your administrative display name and telephone contact.
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-base uppercase">
              {admin?.fullName ? admin.fullName.charAt(0) : 'A'}
            </div>
          </div>

          <div className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Full Legal Name <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <FiUser className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  {...register('fullName', {
                    required: 'Full name is required',
                    minLength: { value: 3, message: 'Minimum 3 characters' },
                  })}
                  placeholder="e.g. Administrator"
                  className={`w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                    errors.fullName ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 bg-white'
                  }`}
                />
              </div>
              {errors.fullName && (
                <p className="text-xs text-rose-500 font-medium mt-1">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            {/* Email Address (Read-only) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Address (Primary Identity)
              </label>
              <div className="relative">
                <FiMail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  {...register('email')}
                  readOnly
                  disabled
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-500 font-medium cursor-not-allowed select-none"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Admin email is locked to system identity and cannot be edited directly without security re-authentication.
              </p>
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Contact Phone / WhatsApp
              </label>
              <div className="relative">
                <FiPhone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  {...register('phone')}
                  placeholder="e.g. +92 300 1234567"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-800 bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Change Password Section */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FiKey className="w-4 h-4 text-slate-700" />
                Change Password & Credentials
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Leave these fields blank if you do not want to alter your administrative password.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Current Password */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <FiLock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  {...register('currentPassword')}
                  placeholder="Enter current password"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800 bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* New Password */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <FiLock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    {...register('newPassword', {
                      minLength: { value: 6, message: 'Minimum 6 characters' },
                    })}
                    placeholder="Minimum 6 characters"
                    className={`w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                      errors.newPassword ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 bg-white'
                    }`}
                  />
                </div>
                {errors.newPassword && (
                  <p className="text-xs text-rose-500 font-medium mt-1">
                    {errors.newPassword.message}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <FiLock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    {...register('confirmPassword', {
                      validate: (val) =>
                        !newPasswordWatch ||
                        val === newPasswordWatch ||
                        'Passwords do not match',
                    })}
                    placeholder="Repeat new password"
                    className={`w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                      errors.confirmPassword
                        ? 'border-rose-400 bg-rose-50/20'
                        : 'border-slate-200 bg-white'
                    }`}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-rose-500 font-medium mt-1">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center justify-between pt-2">
          <Link
            to="/admin/settings"
            className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-bold shadow-sm transition disabled:opacity-50 cursor-pointer"
          >
            <FiSave className="w-4 h-4" />
            <span>{submitting ? 'Updating Profile...' : 'Update Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
