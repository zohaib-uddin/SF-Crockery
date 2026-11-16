import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiArrowLeft,
  FiShoppingBag,
  FiPrinter,
  FiClock,
  FiCheckCircle,
  FiCheck,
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
  FiDownload,
  FiShield,
  FiTrash2,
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

export const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  // Form editable states
  const [currentStatus, setCurrentStatus] = useState('pending');
  const [paymentStatus, setPaymentStatus] = useState('Pending');
  const [trackingId, setTrackingId] = useState('');

  const fetchOrder = async () => {
    setLoading(true);
    try {
      // 1. Try dedicated admin order endpoint first
      let orderData = null;
      try {
        const adminRes = await api.get(`/admin/orders/${id}`);
        if (adminRes.data?.success && adminRes.data.data) {
          orderData = adminRes.data.data;
        }
      } catch (_) {}

      // 2. Try standard customer orders endpoint if needed
      if (!orderData) {
        try {
          const res = await api.get(`/orders/${id}`);
          if (res.data?.success && res.data.data) {
            orderData = res.data.data;
          }
        } catch (_) {}
      }

      // 3. Fallback: search in admin orders list
      if (!orderData) {
        try {
          const searchRes = await api.get(`/admin/orders?search=${id}`);
          if (searchRes.data?.success && Array.isArray(searchRes.data.data) && searchRes.data.data.length > 0) {
            orderData = searchRes.data.data.find(
              (o) => String(o.id) === String(id) || String(o.orderNumber) === String(id) || String(o.order_number) === String(id)
            ) || searchRes.data.data[0];
          }
        } catch (_) {}
      }

      if (orderData) {
        setOrder(orderData);
        setCurrentStatus((orderData.status || 'pending').toLowerCase());
        setPaymentStatus(orderData.payment_status || orderData.paymentStatus || 'Pending');
        setTrackingId(orderData.tracking_id || orderData.trackingId || '');
      } else {
        setOrder(null);
      }
    } catch (err) {
      console.error('Error fetching order details:', err);
      toast.error('Unable to retrieve order details.');
      setOrder(null);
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
        payment_status: paymentStatus,
      });

      if (res.data?.success) {
        toast.success(`Order status & payment status successfully updated!`);
        // Refresh local order state
        setOrder((prev) => ({
          ...prev,
          status: currentStatus,
          payment_status: paymentStatus,
          paymentStatus: paymentStatus,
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
          payment_status: paymentStatus,
        });
        if (res2.data?.success) {
          toast.success(`Order status updated to ${currentStatus}!`);
          setOrder((prev) => ({
            ...prev,
            status: currentStatus,
            payment_status: paymentStatus,
            paymentStatus: paymentStatus,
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

  const handleWhatsApp = () => {
    if (!order) return;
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
      toast.error('No contact phone available for customer.');
      return;
    }

    const custName =
      order.customer?.name ||
      order.shippingAddress?.fullName ||
      order.shippingAddress?.full_name ||
      'Customer';
    const orderNum = order.orderNumber || order.order_number || order.id || id;
    const status = (order.status || currentStatus || 'pending').toLowerCase();

    let msg = `Hello ${custName}, regarding your SF Crockery order #${orderNum}: `;
    if (status === 'delivered') {
      msg += `Your parcel has been successfully delivered! We hope you love your tableware. Please let us know if you need anything else.`;
    } else if (status === 'shipped') {
      msg += `Your parcel has been dispatched${trackingId ? ` (Tracking: ${trackingId})` : ''}. Delivery takes 2-4 working days via TCS.`;
    } else if (status === 'processing') {
      msg += `Your order is currently being packed with reinforced bubble wrap for safe delivery.`;
    } else if (status === 'cancelled') {
      msg += `Your order has been cancelled. Please contact us if you need any assistance.`;
    } else {
      msg += `Thank you for your order! We have received your booking and are preparing it for shipment.`;
    }

    window.open(`https://wa.me/${cleaned}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const handleEmail = async () => {
    if (!order) return;
    const email =
      order.contactEmail ||
      order.contact_email ||
      order.shippingAddress?.email ||
      order.shipping_address?.email ||
      order.customer?.email ||
      '';
    if (!email || email === 'N/A') {
      toast.error('No contact email available for customer.');
      return;
    }

    const orderIdentifier = order.id || order.orderNumber || id;
    setSendingEmail(true);
    const toastId = toast.loading(`Sending email to ${email}...`);
    try {
      const res = await api.post(`/admin/orders/${orderIdentifier}/send-email`);
      if (res.data?.success) {
        toast.success(res.data.message || `Email dispatched to ${email}`, { id: toastId });
      } else {
        toast.error(res.data?.message || 'Failed to dispatch customer email.', { id: toastId });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send customer email.', { id: toastId });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleDeleteOrder = async () => {
    if (!order) return;
    const orderIdentifier = order.id || order.orderNumber || id;
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/orders/${orderIdentifier}`);
      if (res.data?.success) {
        toast.success(`Order #${order.orderNumber || order.order_number || order.id} permanently deleted.`);
        navigate('/admin/orders');
      } else {
        toast.error(res.data?.message || 'Failed to delete order.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete order.');
    } finally {
      setIsDeleting(false);
    }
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
  const invoiceId = order.invoice_id || order.invoiceId;
  const statusInfo = STATUS_CONFIG[order.status] || {
    label: order.status,
    bg: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-400',
    icon: FiClock,
  };
  const StatusIcon = statusInfo.icon;

  const shippingAddr = order.shippingAddress || order.shipping_address || {};
  const billingAddr = order.billingAddress || order.billing_address || null;
  const customerName =
    order.customer?.name ||
    shippingAddr.full_name ||
    shippingAddr.fullName ||
    'Valued Customer';
  const customerEmail =
    order.contactEmail ||
    order.contact_email ||
    shippingAddr.email ||
    order.customer?.email ||
    'customer@smcrockery.com';
  const customerPhone =
    order.customer?.phone || shippingAddr.phone || 'N/A';

  const shippingFullAddress = [
    shippingAddr.houseApartment ? shippingAddr.houseApartment : null,
    shippingAddr.streetAddress || shippingAddr.address || shippingAddr.street,
    shippingAddr.landmark ? `(Near: ${shippingAddr.landmark})` : null,
  ]
    .filter(Boolean)
    .join(', ') || shippingAddr.address || shippingAddr.street || 'Address on file';

  const billingFullAddress = billingAddr
    ? [
        billingAddr.houseApartment ? billingAddr.houseApartment : null,
        billingAddr.streetAddress || billingAddr.address || billingAddr.street,
        billingAddr.landmark ? `(Near: ${billingAddr.landmark})` : null,
      ]
        .filter(Boolean)
        .join(', ') || billingAddr.address || billingAddr.street || ''
    : '';

  const isBillingSameAsShipping =
    !billingAddr ||
    (!billingFullAddress && !billingAddr.city && !billingAddr.phone);

  const orderItems = order.items || [];
  const subtotal = Number(order.subtotal ?? order.total_amount ?? 0);
  const discountAmount = Number(order.discountAmount ?? order.discount_amount ?? 0);
  const shippingFee = Number(order.shippingFee ?? order.shipping_fee ?? order.shipping ?? 0);
  const totalAmount = Number(order.totalAmount ?? order.total_amount ?? order.total ?? 0);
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
            {invoiceId && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                #{invoiceId}
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusInfo.bg}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`}></span>
              <StatusIcon className="w-3.5 h-3.5" />
              {statusInfo.label}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => downloadOrderInvoicePdf(order)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition shadow-sm cursor-pointer"
          >
            <FiDownload className="w-4 h-4" />
            <span>Download PDF Invoice</span>
          </button>
          <button
            onClick={handleWhatsApp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition shadow-sm cursor-pointer"
          >
            <FaWhatsapp className="w-4 h-4 text-emerald-600" />
            <span>WhatsApp</span>
          </button>
          <button
            type="button"
            disabled={sendingEmail}
            onClick={handleEmail}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <FiMail className="w-4 h-4 text-blue-600" />
            <span>{sendingEmail ? 'Sending...' : 'Email'}</span>
          </button>

          {confirmDelete ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-50 border border-rose-200 rounded-lg">
              <span className="text-xs font-semibold text-rose-700">Delete order?</span>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteOrder}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded transition cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(false)}
                className="p-1 text-slate-600 hover:bg-slate-200 rounded transition cursor-pointer"
                title="Cancel"
              >
                <FiX className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition shadow-sm cursor-pointer"
            >
              <FiTrash2 className="w-4 h-4 text-rose-600" />
              <span>Delete Order</span>
            </button>
          )}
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

            {/* Payment Status Dropdown */}
            <div className="w-full sm:w-44">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Payment Status
              </label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 bg-white cursor-pointer font-medium"
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Failed">Failed</option>
                <option value="Refunded">Refunded</option>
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
                className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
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
        {/* Left Column (Customer & Shipping Address & Billing Address) */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Customer Account Profile Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FiUser className="w-4 h-4 text-slate-500" />
                Customer Account Profile
              </h3>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${order.user_id ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-700'}`}>
                {order.user_id ? 'Registered Account' : 'Guest Checkout'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="block text-xs font-medium text-slate-400">Account Name</span>
                <span className="font-semibold text-slate-800">
                  {order.customer?.name || (order.user_id ? 'Registered User' : 'Guest Customer')}
                </span>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-400">Account Email</span>
                <span className="font-medium text-slate-700 truncate block">
                  {order.customer?.email || 'N/A (Guest)'}
                </span>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-400">Account Phone</span>
                <span className="font-medium text-slate-700">
                  {order.customer?.phone || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Step 1 Checkout Contact & Verification Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FiMail className="w-4 h-4 text-slate-500" />
                Checkout Step 1 Contact Information
              </h3>
              {order.is_verified !== false && order.isVerified !== false ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <FiCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>OTP Verified</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  <FiAlertCircle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Unverified</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="block text-xs font-medium text-slate-400">Notification & Invoice Email</span>
                <a
                  href={`mailto:${order.contactEmail || order.contact_email || customerEmail}`}
                  className="font-semibold text-blue-600 hover:underline flex items-center gap-1.5 mt-0.5"
                >
                  <FiMail className="w-3.5 h-3.5" />
                  <span>{order.contactEmail || order.contact_email || customerEmail}</span>
                </a>
                <p className="text-[11px] text-slate-400 mt-1">Official invoices and order updates are sent here.</p>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-400">Contact / WhatsApp Phone</span>
                <a
                  href={`tel:${order.contactPhone || order.contact_phone || customerPhone}`}
                  className="font-semibold text-slate-800 hover:text-black flex items-center gap-1.5 mt-0.5"
                >
                  <FiPhone className="w-3.5 h-3.5" />
                  <span>{order.contactPhone || order.contact_phone || 'Not provided'}</span>
                </a>
                <p className="text-[11px] text-slate-400 mt-1">Direct courier dispatch and delivery helpline.</p>
              </div>
            </div>
          </div>

          {/* 3. Shipping Address Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <FiMapPin className="w-4 h-4 text-slate-500" />
              Delivery Destination & Shipping Address
            </h3>

            <div className="text-sm text-slate-700 space-y-1.5">
              <div className="font-bold text-slate-900 text-base">
                {shippingAddr.fullName || shippingAddr.full_name || customerName}
              </div>
              <div className="font-medium text-slate-800">{shippingAddr.address || shippingFullAddress}</div>
              <div className="text-slate-600">
                {[shippingAddr.city, shippingAddr.postal_code || shippingAddr.postalCode, shippingAddr.province, shippingAddr.country || 'Pakistan']
                  .filter(Boolean)
                  .join(', ')}
              </div>
              <div className="text-xs text-slate-500 pt-1 font-medium flex items-center gap-1.5">
                <FiPhone className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Step 2 Delivery Phone:{' '}
                  {shippingAddr.phone || order.step2_phone || order.contactPhone || order.contact_phone || customerPhone}
                </span>
              </div>
            </div>

            {shippingAddr.special_instructions && (
              <div className="mt-3 p-3 bg-amber-50/60 border border-amber-200/60 rounded-lg text-xs text-amber-800">
                <strong>Delivery Note:</strong> {shippingAddr.special_instructions}
              </div>
            )}
          </div>

          {/* 4. Billing Address Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FiTag className="w-4 h-4 text-slate-500" />
                Billing Address
              </h3>
              {isBillingSameAsShipping && (
                <span className="text-xs text-slate-500 font-medium">Same as Shipping</span>
              )}
            </div>

            {!isBillingSameAsShipping ? (
              <div className="text-sm text-slate-700 space-y-1.5">
                <div className="font-bold text-slate-900 text-base">
                  {billingAddr.fullName || billingAddr.full_name || customerName}
                </div>
                <div className="font-medium text-slate-800">{billingAddr.address || billingFullAddress}</div>
                <div className="text-slate-600">
                  {[billingAddr.city, billingAddr.postal_code || billingAddr.postalCode, billingAddr.province, billingAddr.country || 'Pakistan']
                    .filter(Boolean)
                    .join(', ')}
                </div>
                <div className="text-xs text-slate-500 pt-1 font-medium flex items-center gap-1.5">
                  <FiPhone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Billing Phone: {billingAddr.phone || shippingAddr.phone || customerPhone}</span>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-700 space-y-1.5">
                <div className="font-bold text-slate-900 text-base">
                  {shippingAddr.fullName || shippingAddr.full_name || customerName}
                </div>
                <div className="font-medium text-slate-800">{shippingAddr.address || shippingFullAddress}</div>
                <div className="text-slate-600">
                  {[shippingAddr.city, shippingAddr.postal_code || shippingAddr.postalCode, shippingAddr.province, shippingAddr.country || 'Pakistan']
                    .filter(Boolean)
                    .join(', ')}
                </div>
                <div className="text-xs text-slate-500 pt-1 font-medium flex items-center gap-1.5">
                  <FiPhone className="w-3.5 h-3.5 text-slate-400" />
                  <span>Contact Phone: {shippingAddr.phone || order.step2_phone || customerPhone}</span>
                </div>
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
                <span>Delivery Charges</span>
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
              {(() => {
                const rawPay = (order.paymentStatus || order.payment_status || 'Pending').toLowerCase();
                if (rawPay === 'paid') {
                  return (
                    <span className="font-semibold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Paid
                    </span>
                  );
                }
                if (rawPay === 'failed') {
                  return (
                    <span className="font-semibold px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                      Failed
                    </span>
                  );
                }
                if (rawPay === 'refunded') {
                  return (
                    <span className="font-semibold px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 border border-purple-200">
                      Refunded
                    </span>
                  );
                }
                return (
                  <span className="font-semibold px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                    Pending
                  </span>
                );
              })()}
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
