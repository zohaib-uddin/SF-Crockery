import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
  FiArrowLeft,
  FiSend,
  FiBell,
  FiVolume2,
  FiCalendar,
  FiEye,
  FiAlertCircle,
  FiGlobe,
  FiInfo,
} from 'react-icons/fi';
import api from '../../utils/api.js';

export const NotificationFormPage = () => {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      type: 'broadcast',
      title: '',
      message: '',
      expiry_date: '',
    },
  });

  const typeWatch = watch('type');
  const titleWatch = watch('title');
  const messageWatch = watch('message');

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const payload = {
        type: data.type,
        title: data.title.trim(),
        message: data.message.trim(),
      };

      const res = await api.post('/admin/notifications/broadcast', payload);

      if (res.data?.success) {
        toast.success('Broadcast notification published to all shoppers!');
        navigate('/admin/notifications');
      } else {
        toast.error(res.data?.message || 'Failed to dispatch notification.');
      }
    } catch (err) {
      console.error('Failed to create broadcast notification:', err);
      // Fallback endpoint
      try {
        const payload = {
          type: data.type,
          title: data.title.trim(),
          message: data.message.trim(),
        };
        const res2 = await api.post('/notifications/broadcast', payload);
        if (res2.data?.success) {
          toast.success('Broadcast notification published to all shoppers!');
          navigate('/admin/notifications');
        } else {
          toast.error('Failed to send broadcast.');
        }
      } catch {
        toast.error('Failed to send broadcast notification.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-24">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/admin/dashboard" className="hover:text-slate-800 transition">
              Dashboard
            </Link>
            <span>/</span>
            <Link to="/admin/notifications" className="hover:text-slate-800 transition">
              Notifications
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold">New Broadcast</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/notifications"
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Return to Notifications"
            >
              <FiArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FiBell className="w-6 h-6 text-slate-700" />
              Dispatch Global Broadcast
            </h1>
          </div>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Broadcast Announcement</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Send an instant announcement to all registered customers and storefront visitors.
            </p>
          </div>

          <div className="space-y-4">
            {/* Notification Type */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Announcement Category <span className="text-rose-500">*</span>
              </label>
              <select
                {...register('type', { required: 'Please select an announcement type' })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white font-medium focus:outline-none focus:ring-2 focus:ring-slate-800 cursor-pointer"
              >
                <option value="broadcast">📢 General Broadcast Announcement</option>
                <option value="promotion">🏷️ Promotional Discount & Seasonal Sale</option>
                <option value="new_arrival">🍽️ New Crockery Collection Arrival</option>
                <option value="shipping_update">🚚 Nationwide Delivery Alert</option>
                <option value="system">⚠️ System Notice / Holiday Operations</option>
              </select>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Notification Headline / Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...register('title', {
                  required: 'Headline title is required',
                  minLength: { value: 5, message: 'Minimum 5 characters' },
                  maxLength: { value: 120, message: 'Maximum 120 characters' },
                })}
                placeholder="e.g. Eid Luxury Collection Now Live — Enjoy Flat 20% Off!"
                className={`w-full px-4 py-2.5 border rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                  errors.title ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 bg-white'
                }`}
              />
              {errors.title && (
                <p className="text-xs text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <FiAlertCircle className="w-3.5 h-3.5" />
                  {errors.title.message}
                </p>
              )}
            </div>

            {/* Message Body */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Detailed Message Body <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={5}
                {...register('message', {
                  required: 'Message content is required',
                  minLength: { value: 15, message: 'Minimum 15 characters' },
                  maxLength: { value: 1000, message: 'Maximum 1000 characters' },
                })}
                placeholder="Write the full announcement message here. Describe discounts, coupon codes, featured sets, and shipping deadlines..."
                className={`w-full p-4 border rounded-lg text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                  errors.message ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 bg-white'
                }`}
              />
              {errors.message && (
                <p className="text-xs text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <FiAlertCircle className="w-3.5 h-3.5" />
                  {errors.message.message}
                </p>
              )}
            </div>

            {/* Optional Expiry Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Optional Expiry Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  {...register('expiry_date')}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-800"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Leave blank if this is an evergreen or ongoing announcement.
              </p>
            </div>
          </div>
        </div>

        {/* Live Preview Section */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FiEye className="w-4 h-4 text-slate-600" />
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Live Customer UI Preview
              </h3>
            </div>
            <span className="text-xs text-slate-400">What shoppers will see</span>
          </div>

          {/* In-app Notification Card Preview */}
          <div className="max-w-md mx-auto bg-white rounded-xl border border-slate-200 shadow-md p-4 space-y-2">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                <FiBell className="w-4 h-4" />
              </div>
              <div className="space-y-1 w-full">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                    {typeWatch || 'Broadcast'}
                  </span>
                  <span className="text-[10px] text-slate-400">Just now</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">
                  {titleWatch || 'Your Announcement Headline Will Appear Here'}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {messageWatch ||
                    'Detailed message text preview. Customers will read this inside their notification inbox and banner popover.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 py-3.5 px-6 shadow-lg">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/admin/notifications')}
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-bold shadow-sm transition disabled:opacity-50"
            >
              <FiSend className="w-4 h-4" />
              <span>{submitting ? 'Broadcasting...' : 'Send Broadcast Announcement'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
