import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiShoppingBag,
  FiSearch,
  FiFilter,
  FiCalendar,
  FiEye,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiCheckCircle,
  FiTruck,
  FiXCircle,
  FiPackage,
  FiArrowUpRight,
  FiDollarSign,
  FiUser,
  FiDownload,
  FiMail,
  FiRotateCcw,
  FiTrash2,
  FiCheck,
  FiX,
} from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import api from '../../utils/api.js';
import { downloadOrderInvoicePdf } from '../../../utils/invoiceGenerator.ts';

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    bg: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
    icon: FiClock,
  },
  processing: {
    label: 'Processing',
    bg: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    icon: FiPackage,
  },
  shipped: {
    label: 'Shipped',
    bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    icon: FiTruck,
  },
  delivered: {
    label: 'Delivered',
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    icon: FiCheckCircle,
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    icon: FiXCircle,
  },
};

export const OrderList = ({ defaultStatus = '' }) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters state
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(
    defaultStatus || searchParams.get('status') || ''
  );
  const [startDate, setStartDate] = useState(searchParams.get('startDate') || '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') || '');

  // Pagination
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);

  const highlightId = searchParams.get('highlight') || '';

  // Action states
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [sendingEmailId, setSendingEmailId] = useState(null);

  const fetchOrders = async (showRefreshIndicator = false, overrides = null) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    else setLoading(true);

    try {
      const qSearch = overrides?.search !== undefined ? overrides.search : search;
      const qStatus = overrides?.statusFilter !== undefined ? overrides.statusFilter : statusFilter;
      const qStart = overrides?.startDate !== undefined ? overrides.startDate : startDate;
      const qEnd = overrides?.endDate !== undefined ? overrides.endDate : endDate;
      const qPage = overrides?.page !== undefined ? overrides.page : page;

      const params = new URLSearchParams();
      params.append('page', qPage.toString());
      params.append('limit', (highlightId ? 50 : limit).toString());

      if (qSearch.trim()) params.append('search', qSearch.trim());
      if (qStatus) params.append('status', qStatus);
      if (qStart) params.append('startDate', qStart);
      if (qEnd) params.append('endDate', qEnd);

      const res = await api.get(`/admin/orders?${params.toString()}`);

      if (res.data?.success) {
        setOrders(res.data.data || []);
        setTotal(res.data.meta?.total || (res.data.data ? res.data.data.length : 0));
      } else {
        setOrders([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('Failed to load orders:', err);
      toast.error('Unable to fetch orders from server.');
      setOrders([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [page, statusFilter, startDate, endDate, highlightId]);

  useEffect(() => {
    if (!highlightId || loading || orders.length === 0) return;
    const el = document.querySelector(`[data-highlight-id="${highlightId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightId, loading, orders]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!search.trim() && !statusFilter && !startDate && !endDate) {
      toast.error('Please enter a search term, status, or date range to filter orders.');
      return;
    }
    setPage(1);
    fetchOrders(false, { page: 1 });
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter(defaultStatus || '');
    setStartDate('');
    setEndDate('');
    setPage(1);
    setSearchParams({});
    fetchOrders(false, {
      search: '',
      statusFilter: defaultStatus || '',
      startDate: '',
      endDate: '',
      page: 1,
    });
  };

  const handleWhatsApp = (order) => {
    const rawPhone =
      order.contactPhone ||
      order.contact_phone ||
      order.shippingAddress?.phone ||
      order.shipping_address?.phone ||
      order.customer?.phone ||
      '';
    let cleaned = rawPhone.replace(/\D/g, '');
    if (cleaned.startsWith('03')) cleaned = '92' + cleaned.slice(1);
    else if (cleaned.startsWith('3') && cleaned.length === 10) cleaned = '92' + cleaned;
    else if (!cleaned.startsWith('92') && cleaned.length === 10) cleaned = '92' + cleaned;

    if (!cleaned) {
      toast.error('No contact phone number available for this order.');
      return;
    }

    const custName =
      order.customer?.name ||
      order.shippingAddress?.fullName ||
      order.shippingAddress?.full_name ||
      'Customer';
    const orderNum = order.orderNumber || order.order_number || order.id;
    const status = (order.status || 'pending').toLowerCase();

    let msg = `Hello ${custName}, regarding your SF Crockery order #${orderNum}: `;
    if (status === 'delivered') {
      msg += `Your parcel has been successfully delivered! We hope you love your dining pieces. Please let us know if you need anything else.`;
    } else if (status === 'shipped') {
      msg += `Your parcel has been dispatched${order.trackingId ? ` (Tracking: ${order.trackingId})` : ''}. Delivery takes 2-4 working days via TCS.`;
    } else if (status === 'processing') {
      msg += `Your order is currently being packed with reinforced bubble wrap for safe delivery.`;
    } else if (status === 'cancelled') {
      msg += `Your order has been cancelled. Please contact us if you need any assistance.`;
    } else {
      msg += `Thank you for your order! We have received your booking and are preparing it for shipment.`;
    }

    window.open(`https://wa.me/${cleaned}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleEmail = async (order) => {
    const orderId = order.id || order.orderNumber;
    const email =
      order.contactEmail ||
      order.contact_email ||
      order.shippingAddress?.email ||
      order.shipping_address?.email ||
      order.customer?.email ||
      '';
    if (!email || email === 'N/A') {
      toast.error('No contact email available for this order.');
      return;
    }

    setSendingEmailId(orderId);
    const toastId = toast.loading(`Sending status update email to ${email}...`);
    try {
      const res = await api.post(`/admin/orders/${orderId}/send-email`);
      if (res.data?.success) {
        toast.success(res.data.message || `Email sent to ${email}`, { id: toastId });
      } else {
        toast.error(res.data?.message || 'Failed to send email.', { id: toastId });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send customer email.', { id: toastId });
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleDeleteOrder = async (order) => {
    const orderId = order.id || order.orderNumber;
    const orderNum = order.orderNumber || order.order_number || order.id;
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/orders/${orderId}`);
      if (res.data?.success) {
        toast.success(`Order #${orderNum} deleted.`);
        setOrders((prev) => prev.filter((o) => (o.id || o.orderNumber) !== orderId));
        setTotal((prev) => Math.max(0, prev - 1));
        setDeletingId(null);
      } else {
        toast.error(res.data?.message || 'Failed to delete order.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete order.');
    } finally {
      setIsDeleting(false);
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatPrice = (val) => {
    const num = parseFloat(val) || 0;
    return `₨ ${num.toLocaleString('en-PK')}`;
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FiShoppingBag className="w-6 h-6 text-slate-700" />
            Orders Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage customer orders, monitor payment statuses, and fulfill shipments.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => fetchOrders(true)}
            disabled={loading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors shadow-sm disabled:opacity-50"
            title="Refresh order records"
          >
            <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {/* Search Input */}
          <div className="md:col-span-3 relative">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Search</label>
            <div className="relative">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order # or Customer..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition"
              />
            </div>
          </div>

          {/* Status Dropdown - Filters solely by Order Status */}
          <div className="md:col-span-3 relative">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Order Status</label>
            <div className="relative">
              <FiFilter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-9 pr-8 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent bg-white transition appearance-none cursor-pointer"
              >
                <option value="">All Order Statuses</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Start Date */}
          <div className="md:col-span-2 relative">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              title="Start Date"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent bg-white text-slate-700"
            />
          </div>

          {/* End Date */}
          <div className="md:col-span-2 relative">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              title="End Date"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent bg-white text-slate-700"
            />
          </div>

          {/* Action Buttons: Filter & Clear All */}
          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition shadow-sm flex items-center justify-center cursor-pointer"
              title="Apply filters"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition shadow-sm flex items-center justify-center gap-1 cursor-pointer"
              title="Clear all filters"
            >
              <FiRotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </form>

        {/* Active Filter Pills */}
        {(search || statusFilter || startDate || endDate) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <span className="font-medium text-slate-400">Active filters:</span>
            {search && (
              <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-md">
                Search: <strong>{search}</strong>
              </span>
            )}
            {statusFilter && (
              <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-md capitalize">
                Status: <strong>{statusFilter}</strong>
              </span>
            )}
            {(startDate || endDate) && (
              <span className="px-2 py-1 bg-slate-100 text-slate-700 rounded-md">
                Date: {startDate || 'Start'} → {endDate || 'Now'}
              </span>
            )}
            <button
              onClick={handleResetFilters}
              className="text-xs text-rose-600 hover:text-rose-800 underline font-medium ml-1"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Main Table & Mobile Card View */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3">
                <div className="h-5 bg-slate-200 rounded w-28"></div>
                <div className="h-5 bg-slate-200 rounded w-36"></div>
                <div className="h-5 bg-slate-200 rounded w-24"></div>
                <div className="h-5 bg-slate-200 rounded w-20"></div>
                <div className="h-5 bg-slate-200 rounded w-24"></div>
                <div className="h-5 bg-slate-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
              <FiShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No orders found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              There are no orders matching your current filters or date range.
            </p>
            {(search || statusFilter || startDate || endDate) && (
              <button
                onClick={handleResetFilters}
                className="mt-4 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">
                      Order #
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Customer
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Date
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Total Amount
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Payment Status
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Order Status
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => {
                    const statusInfo = STATUS_CONFIG[order.status] || {
                      label: order.status,
                      bg: 'bg-slate-100 text-slate-700 border-slate-200',
                      dot: 'bg-slate-400',
                      icon: FiClock,
                    };
                    const StatusIcon = statusInfo.icon;
                    const isPaid = order.paymentStatus === 'paid' || order.payment_status === 'paid';

                    const customerName =
                      order.customer?.name ||
                      order.shippingAddress?.full_name ||
                      order.shipping_address?.full_name ||
                      'Customer';
                    const customerEmail =
                      order.contactEmail ||
                      order.contact_email ||
                      order.shippingAddress?.email ||
                      order.shipping_address?.email ||
                      order.customer?.email ||
                      '';

                    const isHighlighted =
                      highlightId &&
                      (String(order.id) === String(highlightId) ||
                        String(order.orderNumber || order.order_number) === String(highlightId));

                    return (
                      <tr
                        key={order.id || order.orderNumber}
                        data-highlight-id={order.id || order.orderNumber}
                        className={`transition-colors ${
                          isHighlighted
                            ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400'
                            : 'hover:bg-slate-50/75'
                        }`}
                      >
                        {/* Order Number */}
                        <td className="px-6 py-4 font-semibold text-slate-900 whitespace-nowrap">
                          <Link
                            to={`/admin/orders/${order.id || order.orderNumber}`}
                            className="inline-flex items-center gap-1.5 text-slate-900 hover:text-blue-600 transition"
                          >
                            <span>#{order.orderNumber || order.order_number || order.id}</span>
                            <FiArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                          </Link>
                          {order.trackingId && (
                            <span className="block text-xs font-mono text-slate-400 font-normal mt-0.5">
                              Track: {order.trackingId}
                            </span>
                          )}
                        </td>

                        {/* Customer */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-slate-800">{customerName}</div>
                          {customerEmail && (
                            <div className="text-xs text-slate-400">{customerEmail}</div>
                          )}
                        </td>

                        {/* Date */}
                        <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                          {formatDate(order.createdAt || order.created_at)}
                        </td>

                        {/* Total Amount */}
                        <td className="px-6 py-4 whitespace-nowrap font-semibold text-slate-900">
                          <div>{formatPrice(order.totalAmount ?? order.total_amount ?? 0)}</div>
                          {(() => {
                            const fee = Number(order.shippingFee ?? order.shipping_fee ?? 0);
                            return (
                              <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                                Delivery:{' '}
                                <span className={fee > 0 ? 'font-semibold text-slate-700' : 'font-semibold text-emerald-700'}>
                                  {fee > 0 ? formatPrice(fee) : 'FREE'}
                                </span>
                              </div>
                            );
                          })()}
                        </td>

                        {/* Payment Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {(() => {
                            const raw = (order.paymentStatus || order.payment_status || 'Pending').toLowerCase();
                            if (raw === 'paid') {
                              return (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                  Paid
                                </span>
                              );
                            }
                            if (raw === 'failed') {
                              return (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                                  Failed
                                </span>
                              );
                            }
                            if (raw === 'refunded') {
                              return (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
                                  Refunded
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                                Pending
                              </span>
                            );
                          })()}
                        </td>

                        {/* Order Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusInfo.bg}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></span>
                            <StatusIcon className="w-3 h-3" />
                            {statusInfo.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          {deletingId === (order.id || order.orderNumber) ? (
                            <div className="inline-flex items-center gap-1.5 p-1 bg-rose-50 border border-rose-200 rounded-xl">
                              <span className="text-[11px] font-semibold text-rose-700 pl-1">
                                Delete?
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(order)}
                                disabled={isDeleting}
                                className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                {isDeleting ? '...' : 'Yes'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingId(null)}
                                disabled={isDeleting}
                                className="p-1 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer"
                              >
                                <FiX className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <Link
                                to={`/admin/orders/${order.id || order.orderNumber}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition cursor-pointer"
                                title="View Order Details"
                              >
                                <FiEye className="w-3.5 h-3.5" />
                                <span>Details</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => downloadOrderInvoicePdf(order)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition shadow-2xs cursor-pointer"
                                title="Download PDF Invoice"
                              >
                                <FiDownload className="w-3.5 h-3.5" />
                                <span>Invoice</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleWhatsApp(order)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-medium transition cursor-pointer"
                                title="Message Customer on WhatsApp"
                              >
                                <FaWhatsapp className="w-3.5 h-3.5 text-emerald-600" />
                                <span>WhatsApp</span>
                              </button>
                              <button
                                type="button"
                                disabled={sendingEmailId === (order.id || order.orderNumber)}
                                onClick={() => handleEmail(order)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50"
                                title="Send Email to Customer"
                              >
                                <FiMail className="w-3.5 h-3.5 text-blue-600" />
                                <span>{sendingEmailId === (order.id || order.orderNumber) ? 'Sending...' : 'Email'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingId(order.id || order.orderNumber)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                title="Delete Order"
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

            {/* Mobile Responsive Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {orders.map((order) => {
                const statusInfo = STATUS_CONFIG[order.status] || {
                  label: order.status,
                  bg: 'bg-slate-100 text-slate-700 border-slate-200',
                  dot: 'bg-slate-400',
                  icon: FiClock,
                };
                const StatusIcon = statusInfo.icon;
                const isPaid = order.paymentStatus === 'paid' || order.payment_status === 'paid';
                const customerName =
                  order.customer?.name ||
                  order.shippingAddress?.full_name ||
                  order.shipping_address?.full_name ||
                  'Customer';

                const isHighlighted =
                  highlightId &&
                  (String(order.id) === String(highlightId) ||
                    String(order.orderNumber || order.order_number) === String(highlightId));

                return (
                  <div
                    key={order.id || order.orderNumber}
                    data-highlight-id={order.id || order.orderNumber}
                    className={`p-4 space-y-3 ${
                      isHighlighted ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Link
                        to={`/admin/orders/${order.id || order.orderNumber}`}
                        className="font-bold text-slate-900 hover:text-blue-600 flex items-center gap-1"
                      >
                        #{order.orderNumber || order.order_number || order.id}
                        <FiArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                      </Link>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusInfo.bg}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex justify-between">
                      <span>Customer: {customerName}</span>
                      <span>{formatDate(order.createdAt || order.created_at)}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {formatPrice(order.totalAmount ?? order.total_amount ?? 0)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium capitalize">
                          Payment: {order.paymentStatus || order.payment_status || 'Pending'} &bull;{' '}
                          {(() => {
                            const fee = Number(order.shippingFee ?? order.shipping_fee ?? 0);
                            return `Delivery: ${fee > 0 ? formatPrice(fee) : 'FREE'}`;
                          })()}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {deletingId === (order.id || order.orderNumber) ? (
                          <div className="flex items-center gap-1.5 p-1 bg-rose-50 border border-rose-200 rounded-lg">
                            <span className="text-[11px] font-semibold text-rose-700 pl-1">Delete?</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(order)}
                              disabled={isDeleting}
                              className="px-2 py-1 bg-rose-600 text-white rounded text-[11px] font-bold"
                            >
                              {isDeleting ? '...' : 'Yes'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="p-1 text-slate-500"
                            >
                              <FiX className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <Link
                              to={`/admin/orders/${order.id || order.orderNumber}`}
                              className="px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <FiEye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => downloadOrderInvoicePdf(order)}
                              className="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <FiDownload className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleWhatsApp(order)}
                              className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-medium hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                              title="WhatsApp"
                            >
                              <FaWhatsapp className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                            <button
                              type="button"
                              disabled={sendingEmailId === (order.id || order.orderNumber)}
                              onClick={() => handleEmail(order)}
                              className="px-2.5 py-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-medium hover:bg-blue-100 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              title="Email"
                            >
                              <FiMail className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(order.id || order.orderNumber)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                              title="Delete Order"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
              <div>
                Showing <span className="font-semibold text-slate-900">{orders.length > 0 ? (page - 1) * limit + 1 : 0}</span> to{' '}
                <span className="font-semibold text-slate-900">
                  {Math.min(page * limit, total)}
                </span>{' '}
                of <span className="font-semibold text-slate-900">{total}</span> orders
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <FiChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>

                <span className="px-2 py-1 font-medium text-slate-800">
                  Page {page} of {totalPages}
                </span>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <span>Next</span>
                  <FiChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
