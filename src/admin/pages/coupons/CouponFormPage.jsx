import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import {
  FiArrowLeft,
  FiSave,
  FiTag,
  FiCalendar,
  FiPercent,
  FiCheckCircle,
  FiXCircle,
  FiAlertCircle,
} from 'react-icons/fi';
import api from '../../utils/api.js';

export const CouponFormPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [fetching, setFetching] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  // Today's date formatted as YYYY-MM-DD for default
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const nextMonthStr = format(new Date(Date.now() + 86400000 * 30), 'yyyy-MM-dd');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      code: '',
      discount_percentage: 10,
      start_date: todayStr,
      end_date: nextMonthStr,
      is_active: true,
    },
  });

  const startDateWatch = watch('start_date');
  const codeWatch = watch('code');
  const discountWatch = watch('discount_percentage');
  const isActiveWatch = watch('is_active');

  // Load existing coupon if editing
  useEffect(() => {
    if (isEditing) {
      const loadCoupon = async () => {
        setFetching(true);
        try {
          const res = await api.get(`/admin/coupons/${id}`);
          if (res.data?.success && res.data.data) {
            const coupon = res.data.data;
            reset({
              code: coupon.code,
              discount_percentage: coupon.discount_percentage,
              start_date: coupon.start_date
                ? format(parseISO(coupon.start_date), 'yyyy-MM-dd')
                : todayStr,
              end_date: coupon.end_date
                ? format(parseISO(coupon.end_date), 'yyyy-MM-dd')
                : nextMonthStr,
              is_active: Boolean(coupon.is_active),
            });
          } else {
            // Fallback: list search
            const allRes = await api.get('/admin/coupons');
            const found = allRes.data?.data?.find((c) => String(c.id) === String(id));
            if (found) {
              reset({
                code: found.code,
                discount_percentage: found.discount_percentage,
                start_date: found.start_date
                  ? format(parseISO(found.start_date), 'yyyy-MM-dd')
                  : todayStr,
                end_date: found.end_date
                  ? format(parseISO(found.end_date), 'yyyy-MM-dd')
                  : nextMonthStr,
                is_active: Boolean(found.is_active),
              });
            } else {
              toast.error('Coupon not found.');
              navigate('/admin/coupons');
            }
          }
        } catch (err) {
          console.error('Failed to load coupon for editing:', err);
          toast.error('Could not load coupon details.');
          navigate('/admin/coupons');
        } finally {
          setFetching(false);
        }
      };
      loadCoupon();
    }
  }, [id, isEditing, reset, navigate]);

  const onSubmit = async (data) => {
    // Custom validation: End date cannot be before start date
    if (new Date(data.end_date) < new Date(data.start_date)) {
      toast.error('End date cannot be earlier than start date.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        code: data.code.trim().toUpperCase(),
        discount_percentage: Number(data.discount_percentage),
        start_date: new Date(data.start_date).toISOString(),
        end_date: new Date(data.end_date).toISOString(),
        is_active: Boolean(data.is_active),
      };

      if (isEditing) {
        const res = await api.put(`/admin/coupons/${id}`, payload);
        if (res.data?.success) {
          toast.success('Coupon updated successfully!');
          navigate('/admin/coupons');
        } else {
          toast.error(res.data?.message || 'Failed to update coupon.');
        }
      } else {
        const res = await api.post('/admin/coupons', payload);
        if (res.data?.success) {
          toast.success('New coupon created successfully!');
          navigate('/admin/coupons');
        } else {
          toast.error(res.data?.message || 'Failed to create coupon.');
        }
      }
    } catch (err) {
      console.error('Coupon form submission error:', err);
      const msg = err.response?.data?.message || 'Server error saving coupon.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (fetching) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="h-8 bg-slate-200 rounded w-48 animate-pulse"></div>
        <div className="h-96 bg-white border border-slate-200 rounded-xl p-6 animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-24">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/admin/dashboard" className="hover:text-slate-800 transition">
              Dashboard
            </Link>
            <span>/</span>
            <Link to="/admin/coupons" className="hover:text-slate-800 transition">
              Coupons
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold">
              {isEditing ? `Edit Coupon #${id}` : 'Create New Coupon'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/coupons"
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Return to Coupons"
            >
              <FiArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FiTag className="w-6 h-6 text-slate-700" />
              {isEditing ? 'Edit Coupon Voucher' : 'Create Promotional Coupon'}
            </h1>
          </div>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-bold text-slate-900">Coupon Details</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Specify the discount code customers will enter at checkout to redeem savings.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Coupon Code */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Coupon Code <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  {...register('code', {
                    required: 'Coupon code is required',
                    minLength: { value: 3, message: 'Minimum 3 characters' },
                    maxLength: { value: 20, message: 'Maximum 20 characters' },
                  })}
                  onChange={(e) => {
                    setValue('code', e.target.value.toUpperCase(), { shouldValidate: true });
                  }}
                  placeholder="e.g. LUXURY20"
                  className={`w-full px-4 py-2.5 border rounded-lg uppercase font-mono font-bold tracking-wider text-sm focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                    errors.code ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200 bg-white'
                  }`}
                />
              </div>
              {errors.code && (
                <p className="text-xs text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <FiAlertCircle className="w-3.5 h-3.5" />
                  {errors.code.message}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                Always formatted uppercase. Spaces will be stripped.
              </p>
            </div>

            {/* Discount Percentage */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Discount Percentage (%) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max="100"
                  {...register('discount_percentage', {
                    required: 'Discount percentage is required',
                    min: { value: 1, message: 'Discount must be at least 1%' },
                    max: { value: 100, message: 'Discount cannot exceed 100%' },
                    valueAsNumber: true,
                  })}
                  placeholder="e.g. 15"
                  className={`w-full pl-4 pr-10 py-2.5 border rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                    errors.discount_percentage
                      ? 'border-rose-400 bg-rose-50/20'
                      : 'border-slate-200 bg-white'
                  }`}
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                  %
                </span>
              </div>
              {errors.discount_percentage && (
                <p className="text-xs text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <FiAlertCircle className="w-3.5 h-3.5" />
                  {errors.discount_percentage.message}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                Calculated dynamically against order subtotal at checkout.
              </p>
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Start Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                {...register('start_date', { required: 'Start date is required' })}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-800"
              />
              {errors.start_date && (
                <p className="text-xs text-rose-500 font-medium mt-1">
                  {errors.start_date.message}
                </p>
              )}
            </div>

            {/* End Date */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                End Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                {...register('end_date', {
                  required: 'End date is required',
                  validate: (value) =>
                    !startDateWatch ||
                    new Date(value) >= new Date(startDateWatch) ||
                    'End date cannot be before start date',
                })}
                className={`w-full px-3 py-2.5 border rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-800 ${
                  errors.end_date ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200'
                }`}
              />
              {errors.end_date && (
                <p className="text-xs text-rose-500 font-medium mt-1 flex items-center gap-1">
                  <FiAlertCircle className="w-3.5 h-3.5" />
                  {errors.end_date.message}
                </p>
              )}
            </div>
          </div>

          {/* Status Switch */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Coupon Active Status</h3>
              <p className="text-xs text-slate-500">
                Inactive coupons cannot be applied or redeemed by storefront shoppers.
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                {...register('is_active')}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              <span className="ml-3 text-xs font-semibold text-slate-700">
                {isActiveWatch ? 'Active & Usable' : 'Disabled'}
              </span>
            </label>
          </div>
        </div>

        {/* Live Preview Card */}
        <div className="bg-slate-900 text-white rounded-xl p-6 shadow-md space-y-3">
          <div className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
            Live Customer Preview
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg bg-slate-800/80 border border-slate-700">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xl">
                %
              </div>
              <div>
                <div className="font-mono font-bold text-lg text-white tracking-wider">
                  {codeWatch || 'YOUR_CODE'}
                </div>
                <div className="text-xs text-slate-300">
                  Save {discountWatch || 10}% on luxury crockery collections
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-400 sm:text-right">
              <div>Valid from: {startDateWatch || todayStr}</div>
              <div className="font-semibold text-amber-400">
                Status: {isActiveWatch ? 'Available at Checkout' : 'Temporarily Inactive'}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Action Footer */}
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 py-3.5 px-6 shadow-lg">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/admin/coupons')}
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
              <FiSave className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : isEditing ? 'Update Coupon' : 'Save Coupon'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
