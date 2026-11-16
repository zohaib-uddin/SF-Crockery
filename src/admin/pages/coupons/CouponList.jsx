import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import {
  FiTag,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiSearch,
  FiRefreshCw,
  FiCheckCircle,
  FiXCircle,
  FiCalendar,
  FiPercent,
  FiCheck,
  FiX,
  FiAlertCircle,
} from 'react-icons/fi';
import api from '../../utils/api.js';

export const CouponList = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight') || '';

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'active', 'expired'

  // Inline delete confirmation state (no browser confirm)
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCoupons = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    else setLoading(true);

    try {
      // Connect to backend coupons endpoint
      const res = await api.get('/admin/coupons');
      if (res.data?.success) {
        setCoupons(res.data.data || []);
      } else {
        // Fallback to /api/coupons if needed
        const res2 = await api.get('/coupons');
        setCoupons(res2.data?.data || []);
      }
    } catch (err) {
      console.error('Failed to load coupons:', err);
      try {
        const res2 = await api.get('/coupons');
        setCoupons(res2.data?.data || []);
      } catch (err2) {
        toast.error('Unable to fetch discount coupons from server.');
        setCoupons([]);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  useEffect(() => {
    if (!highlightId || loading || coupons.length === 0) return;
    const el = document.querySelector(`[data-highlight-id="${highlightId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightId, loading, coupons]);

  const handleDeleteCoupon = async (id) => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/coupons/${id}`);
      if (res.data?.success) {
        toast.success('Coupon removed successfully.');
        setCoupons((prev) => prev.filter((c) => c.id !== id));
        setDeletingId(null);
      } else {
        toast.error(res.data?.message || 'Failed to delete coupon.');
      }
    } catch (err) {
      console.error('Failed to delete coupon:', err);
      // Fallback endpoint
      try {
        const res2 = await api.delete(`/coupons/${id}`);
        if (res2.data?.success) {
          toast.success('Coupon removed successfully.');
          setCoupons((prev) => prev.filter((c) => c.id !== id));
          setDeletingId(null);
        } else {
          toast.error('Failed to delete coupon.');
        }
      } catch {
        toast.error('Failed to delete coupon.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDateDisplay = (dateString) => {
    if (!dateString) return 'No limit';
    try {
      const parsed = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
      return format(parsed, 'MMM dd, yyyy');
    } catch {
      return dateString;
    }
  };

  // Check if coupon is expired by date
  const isCouponExpired = (endDateStr) => {
    if (!endDateStr) return false;
    try {
      const end = typeof endDateStr === 'string' ? parseISO(endDateStr) : new Date(endDateStr);
      return end.getTime() < Date.now();
    } catch {
      return false;
    }
  };

  // Filtered coupons
  const filteredCoupons = coupons.filter((coupon) => {
    const matchesSearch =
      coupon.code.toLowerCase().includes(search.toLowerCase().trim()) ||
      String(coupon.discount_percentage).includes(search.trim());

    if (!matchesSearch) return false;

    const expired = isCouponExpired(coupon.end_date);
    if (filterStatus === 'active') {
      return coupon.is_active && !expired;
    }
    if (filterStatus === 'inactive') {
      return !coupon.is_active || expired;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FiTag className="w-6 h-6 text-slate-700" />
            Promotional Coupons & Discounts
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create and manage promotional discount vouchers for storefront checkout.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => fetchCoupons(true)}
            disabled={loading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors shadow-sm disabled:opacity-50"
            title="Refresh coupons"
          >
            <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <Link
            to="/admin/coupons/add"
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add New Coupon</span>
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search coupon code or %..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 transition"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-xs font-medium text-slate-500">Status:</span>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-md transition ${
                filterStatus === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({coupons.length})
            </button>
            <button
              onClick={() => setFilterStatus('active')}
              className={`px-3 py-1.5 rounded-md transition ${
                filterStatus === 'active'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setFilterStatus('inactive')}
              className={`px-3 py-1.5 rounded-md transition ${
                filterStatus === 'inactive'
                  ? 'bg-white text-slate-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inactive / Expired
            </button>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3">
                <div className="h-6 bg-slate-200 rounded w-32"></div>
                <div className="h-6 bg-slate-200 rounded w-20"></div>
                <div className="h-6 bg-slate-200 rounded w-48"></div>
                <div className="h-6 bg-slate-200 rounded w-24"></div>
                <div className="h-6 bg-slate-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        ) : filteredCoupons.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
              <FiTag className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No coupons created yet</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              Get started by creating your first promotional coupon with percentage discounts.
            </p>
            <Link
              to="/admin/coupons/add"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition shadow-sm"
            >
              <FiPlus className="w-4 h-4" />
              <span>Create Coupon</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">
                      Coupon Code
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Discount
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Validity Period
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCoupons.map((coupon) => {
                    const isDeletingThis = deletingId === coupon.id;
                    const expired = isCouponExpired(coupon.end_date);
                    const isActive = coupon.is_active && !expired;
                    const isHighlighted = highlightId && String(coupon.id) === String(highlightId);

                    return (
                      <tr
                        key={coupon.id}
                        data-highlight-id={coupon.id}
                        className={`transition-colors ${
                          isHighlighted
                            ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400'
                            : 'hover:bg-slate-50/75'
                        }`}
                      >
                        {/* Coupon Code */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900 px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-md tracking-wider text-sm">
                              {coupon.code}
                            </span>
                          </div>
                        </td>

                        {/* Discount Percentage */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md text-sm border border-emerald-200">
                            <FiPercent className="w-3.5 h-3.5" />
                            {coupon.discount_percentage}% OFF
                          </span>
                        </td>

                        {/* Validity Period */}
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-600">
                          <div className="flex items-center gap-1.5">
                            <FiCalendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              {formatDateDisplay(coupon.start_date)} —{' '}
                              {formatDateDisplay(coupon.end_date)}
                            </span>
                          </div>
                          {expired && (
                            <span className="text-[11px] text-rose-500 font-semibold block mt-0.5">
                              Expired
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                              {expired ? 'Expired' : 'Inactive'}
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          {isDeletingThis ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 p-1 rounded-lg">
                              <span className="text-[11px] font-medium text-rose-700 px-1">
                                Delete coupon?
                              </span>
                              <button
                                onClick={() => handleDeleteCoupon(coupon.id)}
                                disabled={isDeleting}
                                className="p-1 text-white bg-rose-600 hover:bg-rose-700 rounded text-xs transition"
                                title="Confirm deletion"
                              >
                                <FiCheck className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                disabled={isDeleting}
                                className="p-1 text-slate-600 hover:bg-slate-200 rounded text-xs transition"
                                title="Cancel"
                              >
                                <FiX className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <Link
                                to={`/admin/coupons/edit/${coupon.id}`}
                                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                                title="Edit Coupon"
                              >
                                <FiEdit2 className="w-4 h-4" />
                              </Link>
                              <button
                                onClick={() => setDeletingId(coupon.id)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                                title="Delete Coupon"
                              >
                                <FiTrash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredCoupons.map((coupon) => {
                const expired = isCouponExpired(coupon.end_date);
                const isActive = coupon.is_active && !expired;
                const isHighlighted = highlightId && String(coupon.id) === String(highlightId);

                return (
                  <div
                    key={coupon.id}
                    data-highlight-id={coupon.id}
                    className={`p-4 space-y-3 ${
                      isHighlighted ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900 px-2 py-0.5 bg-slate-100 rounded text-sm border border-slate-200">
                        {coupon.code}
                      </span>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {coupon.discount_percentage}% OFF
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex items-center justify-between">
                      <span>
                        {formatDateDisplay(coupon.start_date)} - {formatDateDisplay(coupon.end_date)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isActive ? 'Active' : expired ? 'Expired' : 'Inactive'}
                      </span>
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                      <Link
                        to={`/admin/coupons/edit/${coupon.id}`}
                        className="px-3 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDeleteCoupon(coupon.id)}
                        className="px-3 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
