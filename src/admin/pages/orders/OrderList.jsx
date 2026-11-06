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
} from 'react-icons/fi';
import api from '../../utils/api.js';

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

  const fetchOrders = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());

      if (search.trim()) params.append('search', search.trim());
      if (statusFilter) params.append('status', statusFilter);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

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
  }, [page, statusFilter, startDate, endDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchOrders();
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter(defaultStatus || '');
    setStartDate('');
    setEndDate('');
    setPage(1);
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
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-4 relative">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order # or Customer..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 focus:border-transparent transition"
            />
          </div>

          {/* Status Dropdown */}
          <div className="md:col-span-3 relative">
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

          {/* Start Date */}
          <div className="md:col-span-2 relative">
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

          {/* Action Buttons */}
          <div className="md:col-span-1 flex items-center gap-2">
            <button
              type="submit"
              className="w-full h-full py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition shadow-sm flex items-center justify-center"
              title="Apply filters"
            >
              Filter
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
                      order.customer?.email ||
                      order.shippingAddress?.email ||
                      order.shipping_address?.email ||
                      '';

                    return (
                      <tr
                        key={order.id || order.orderNumber}
                        className="hover:bg-slate-50/75 transition-colors"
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
                          {formatPrice(order.totalAmount || order.total_amount)}
                        </td>

                        {/* Payment Status */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Paid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                              Unpaid / COD
                            </span>
                          )}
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
                          <Link
                            to={`/admin/orders/${order.id || order.orderNumber}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition"
                          >
                            <FiEye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </Link>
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

                return (
                  <div key={order.id || order.orderNumber} className="p-4 space-y-3">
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

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {formatPrice(order.totalAmount || order.total_amount)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {isPaid ? 'Payment: Paid' : 'Payment: Unpaid/COD'}
                        </div>
                      </div>

                      <Link
                        to={`/admin/orders/${order.id || order.orderNumber}`}
                        className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium shadow-sm hover:bg-slate-800"
                      >
                        View Invoice
                      </Link>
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
