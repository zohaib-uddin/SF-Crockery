import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiArrowLeft,
  FiShoppingBag,
  FiPrinter,
  FiClock,
  FiCheckCircle,
  FiTruck,
  FiPackage,
  FiXCircle,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiDollarSign,
  FiSave,
  FiTag,
  FiAlertCircle,
  FiExternalLink,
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

export const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form editable states
  const [currentStatus, setCurrentStatus] = useState('pending');
  const [trackingId, setTrackingId] = useState('');

  const fetchOrder = async () => {
    setLoading(true);
    try {
      // First try standard order endpoint
      const res = await api.get(`/orders/${id}`);
      if (res.data?.success && res.data.data) {
        const orderData = res.data.data;
        setOrder(orderData);
        setCurrentStatus(orderData.status || 'pending');
        setTrackingId(orderData.tracking_id || orderData.trackingId || '');
      } else {
        // Fallback: search in admin orders list if needed
        const adminRes = await api.get(`/admin/orders?search=${id}`);
        if (adminRes.data?.success && adminRes.data.data?.length > 0) {
          const match = adminRes.data.data.find(
            (o) => String(o.id) === String(id) || String(o.orderNumber) === String(id)
          ) || adminRes.data.data[0];
          setOrder(match);
          setCurrentStatus(match.status || 'pending');
          setTrackingId(match.trackingId || '');
        } else {
          setOrder(null);
        }
      }
    } catch (err) {
      console.error('Error fetching order details:', err);
      // Attempt admin orders query
      try {
        const adminRes = await api.get(`/admin/orders?search=${id}`);
        if (adminRes.data?.success && adminRes.data.data?.length > 0) {
          const match = adminRes.data.data[0];
          setOrder(match);
          setCurrentStatus(match.status || 'pending');
          setTrackingId(match.trackingId || '');
        } else {
          setOrder(null);
        }
      } catch (adminErr) {
        toast.error('Order not found or deleted.');
        setOrder(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchOrder();
    }
  }, [id]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!order) return;

    setSaving(true);
    try {
      const orderIdentifier = order.id || order.orderNumber || id;
      const res = await api.put(`/admin/orders/${orderIdentifier}/status`, {
        status: currentStatus,
        tracking_id: trackingId.trim() || undefined,
      });

      if (res.data?.success) {
        toast.success(`Order status successfully updated to ${currentStatus}!`);
        // Refresh local order state
        setOrder((prev) => ({
          ...prev,
          status: currentStatus,
          trackingId: trackingId.trim(),
          tracking_id: trackingId.trim(),
        }));
      } else {
        toast.error(res.data?.message || 'Failed to update order status.');
      }
    } catch (err) {
      console.error('Failed to update status:', err);
      // Try secondary endpoint
      try {
        const orderIdentifier = order.id || order.orderNumber || id;
        const res2 = await api.put(`/orders/${orderIdentifier}/status`, {
          status: currentStatus,
          tracking_id: trackingId.trim() || undefined,
        });
        if (res2.data?.success) {
          toast.success(`Order status updated to ${currentStatus}!`);
          setOrder((prev) => ({
            ...prev,
            status: currentStatus,
            trackingId: trackingId.trim(),
            tracking_id: trackingId.trim(),
          }));
        } else {
          toast.error('Failed to update order status.');
        }
      } catch (err2) {
        toast.error('Failed to update order status.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatPrice = (val) => {
    const num = parseFloat(val) || 0;
    return `₨ ${num.toLocaleString('en-PK')}`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4 animate-pulse">
          <div className="w-10 h-10 bg-slate-200 rounded-lg"></div>
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 rounded"></div>
            <div className="h-4 w-32 bg-slate-200 rounded"></div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4">
            <div className="h-44 bg-slate-100 rounded-xl animate-pulse"></div>
            <div className="h-72 bg-slate-100 rounded-xl animate-pulse"></div>
          </div>
          <div className="space-y-4">
            <div className="h-60 bg-slate-100 rounded-xl animate-pulse"></div>
            <div className="h-48 bg-slate-100 rounded-xl animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <FiAlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Order Not Found</h2>
        <p className="text-sm text-slate-500 mt-2 mb-6">
          The requested order #{id} could not be located in our records. It may have been deleted or the ID is invalid.
        </p>
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition"
        >
          <FiArrowLeft className="w-4 h-4" />
          <span>Return to Orders</span>
        </Link>
      </div>
    );
  }

  const orderNumber = order.orderNumber || order.order_number || order.id;
  const statusInfo = STATUS_CONFIG[order.status] || {
    label: order.status,
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
    icon: FiClock,
  };
  const StatusIcon = statusInfo.icon;

  const shippingAddr = order.shippingAddress || order.shipping_address || {};
  const customerName =
    order.customer?.name ||
    shippingAddr.full_name ||
    shippingAddr.fullName ||
    'Valued Customer';
  const customerEmail =
    order.customer?.email || shippingAddr.email || 'customer@smcrockery.com';
  const customerPhone =
    order.customer?.phone || shippingAddr.phone || 'N/A';

  const orderItems = order.items || [];
  const subtotal = order.subtotal || order.total_amount || 0;
  const discountAmount = order.discountAmount || order.discount_amount || 0;
  const shippingFee = order.shippingFee || order.shipping_fee || 0;
  const totalAmount = order.totalAmount || order.total_amount || 0;
  const couponCode = order.couponCode || order.coupon_code;

  return (
    <div className="space-y-6 pb-12">
      {/* Breadcrumb Navigation & Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/admin/dashboard" className="hover:text-slate-800 transition">
              Dashboard
            </Link>
            <span>/</span>
            <Link to="/admin/orders" className="hover:text-slate-800 transition">
              Orders
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold">Order #{orderNumber}</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/orders"
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Back to Orders"
            >
              <FiArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Order #{orderNumber}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusInfo.bg}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`}></span>
              <StatusIcon className="w-3.5 h-3.5" />
              {statusInfo.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition shadow-sm"
          >
            <FiPrinter className="w-4 h-4 text-slate-500" />
            <span>Print Invoice</span>
          </button>
        </div>
      </div>

      {/* Top Status & Tracking Management Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <form onSubmit={handleStatusUpdate} className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Order Fulfillment & Status Control
            </h3>
            <p className="text-xs text-slate-500">
              Placed on {formatDate(order.createdAt || order.created_at)} • Payment via{' '}
              <strong className="capitalize text-slate-700">
                {order.paymentMethod || order.payment_method || 'Cash on Delivery'}
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
            {/* Status Dropdown */}
            <div className="w-full sm:w-48">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Order Status
              </label>
              <select
                value={currentStatus}
                onChange={(e) => setCurrentStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 bg-white cursor-pointer font-medium"
              >
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {/* Tracking ID (Highlighted when status is shipped) */}
            <div className="w-full sm:w-56">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1 flex items-center justify-between">
                <span>Tracking ID</span>
                {currentStatus === 'shipped' && (
                  <span className="text-[10px] text-blue-600 font-bold">Required for dispatch</span>
                )}
              </label>
              <input
                type="text"
                value={trackingId}
                onChange={(e) => setTrackingId(e.target.value)}
                placeholder="e.g. TCS-99824151"
                className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 font-mono text-xs ${
                  currentStatus === 'shipped'
                    ? 'border-blue-400 bg-blue-50/20'
                    : 'border-slate-200 bg-white'
                }`}
              />
            </div>

            {/* Save Button */}
            <div className="self-end w-full sm:w-auto">
              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <FiSave className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Update Status'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Two-Column Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (Customer & Shipping Address) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Customer & Recipient Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <FiUser className="w-4 h-4 text-slate-500" />
              Customer Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="block text-xs font-medium text-slate-400">Full Name</span>
                <span className="font-semibold text-slate-800">{customerName}</span>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-400">Email Address</span>
                <a
                  href={`mailto:${customerEmail}`}
                  className="font-medium text-blue-600 hover:underline flex items-center gap-1"
                >
                  <FiMail className="w-3.5 h-3.5" />
                  {customerEmail}
                </a>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-400">Phone Number</span>
                <a
                  href={`tel:${customerPhone}`}
                  className="font-medium text-slate-700 hover:text-slate-900 flex items-center gap-1"
                >
                  <FiPhone className="w-3.5 h-3.5" />
                  {customerPhone}
                </a>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-400">Account Type</span>
                <span className="inline-block px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
                  {order.user_id ? 'Registered Customer' : 'Guest Checkout'}
                </span>
              </div>
            </div>
          </div>

          {/* Shipping Address Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <FiMapPin className="w-4 h-4 text-slate-500" />
              Delivery Destination & Shipping Address
            </h3>

            <div className="text-sm text-slate-700 space-y-1">
              <div className="font-semibold text-slate-900">{customerName}</div>
              <div>{shippingAddr.address || shippingAddr.street || 'Address on file'}</div>
              <div>
                {[shippingAddr.city, shippingAddr.postal_code || shippingAddr.postalCode, shippingAddr.country || 'Pakistan']
                  .filter(Boolean)
                  .join(', ')}
              </div>
              {shippingAddr.phone && (
                <div className="text-xs text-slate-500 pt-1">
                  Contact at delivery: {shippingAddr.phone}
                </div>
              )}
            </div>

            {shippingAddr.special_instructions && (
              <div className="mt-3 p-3 bg-amber-50/60 border border-amber-200/60 rounded-lg text-xs text-amber-800">
                <strong>Delivery Note:</strong> {shippingAddr.special_instructions}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Payment & Billing Summary) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <FiDollarSign className="w-4 h-4 text-slate-500" />
              Payment & Billing Summary
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-medium text-slate-800">{formatPrice(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span className="flex items-center gap-1">
                    <FiTag className="w-3.5 h-3.5" />
                    Coupon Discount {couponCode ? `(${couponCode})` : ''}
                  </span>
                  <span className="font-semibold">-{formatPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>Standard Delivery Fee</span>
                <span className="font-medium text-slate-800">
                  {shippingFee > 0 ? formatPrice(shippingFee) : 'FREE'}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
                <span>Total Amount</span>
                <span className="text-lg text-slate-900">{formatPrice(totalAmount)}</span>
              </div>
            </div>

            {/* Payment Method Badge */}
            <div className="pt-3 border-t border-slate-100 text-xs flex items-center justify-between">
              <span className="text-slate-500">Payment Channel:</span>
              <span className="font-semibold text-slate-800 uppercase px-2.5 py-1 bg-slate-100 rounded-md">
                {order.paymentMethod || order.payment_method || 'Cash on Delivery (COD)'}
              </span>
            </div>

            {/* Payment Status Badge */}
            <div className="text-xs flex items-center justify-between">
              <span className="text-slate-500">Payment Status:</span>
              <span
                className={`font-semibold px-2.5 py-1 rounded-md ${
                  order.paymentStatus === 'paid' || order.payment_status === 'paid'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                {order.paymentStatus === 'paid' || order.payment_status === 'paid'
                  ? 'Paid in Full'
                  : 'Pending Settlement / COD'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Order Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/75 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <FiShoppingBag className="w-4 h-4 text-slate-500" />
            Purchased Crockery Items ({orderItems.length})
          </h3>
          <span className="text-xs text-slate-500">All prices in Pakistani Rupees (PKR)</span>
        </div>

        {orderItems.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No item line details recorded for this historical order.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50/50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-3.5">
                    Product
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Unit Price
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-center">
                    Quantity
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Line Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orderItems.map((item, idx) => {
                  const itemTitle = item.product_name || item.name || item.title || `Item #${idx + 1}`;
                  const itemImg =
                    item.product_image ||
                    item.image ||
                    (item.images && item.images[0]) ||
                    'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=200&q=80';
                  const unitPrice = parseFloat(item.price || item.unit_price) || 0;
                  const qty = parseInt(item.quantity, 10) || 1;
                  const lineTotal = unitPrice * qty;

                  return (
                    <tr key={item.id || idx} className="hover:bg-slate-50/50 transition">
                      <td className="px-6 py-4 flex items-center gap-3">
                        <img
                          src={itemImg}
                          alt={itemTitle}
                          className="w-12 h-12 object-cover rounded-lg border border-slate-200 bg-slate-100 flex-shrink-0"
                          onError={(e) => {
                            e.target.src =
                              'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=200&q=80';
                          }}
                        />
                        <div>
                          <div className="font-semibold text-slate-900">{itemTitle}</div>
                          {item.product_id && (
                            <div className="text-xs text-slate-400">
                              Product ID: #{item.product_id}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 font-medium text-slate-700 whitespace-nowrap">
                        {formatPrice(unitPrice)}
                      </td>

                      <td className="px-6 py-4 text-center font-semibold text-slate-900 whitespace-nowrap">
                        × {qty}
                      </td>

                      <td className="px-6 py-4 text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatPrice(lineTotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
