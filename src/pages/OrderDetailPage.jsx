import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  MapPin,
  CreditCard,
  Printer,
  ArrowLeft,
  ShoppingBag,
  ExternalLink,
  Phone,
  Mail,
  ShieldCheck,
  Tag,
  AlertCircle,
  ChevronRight,
  FileText,
  Download,
  User
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice } from '../utils/formatters.ts';
import { downloadOrderInvoicePdf } from '../utils/invoiceGenerator.ts';

const STATUS_CONFIG = {
  pending: {
    label: 'Order Pending',
    desc: 'Your order has been received and is awaiting confirmation.',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    step: 1,
  },
  processing: {
    label: 'Processing & Packed',
    desc: 'Our warehouse team is inspecting and packaging your crockery.',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
    dot: 'bg-blue-500',
    step: 2,
  },
  shipped: {
    label: 'Shipped / In Transit',
    desc: 'Package dispatched with courier. On its way to your destination.',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dot: 'bg-indigo-500',
    step: 3,
  },
  delivered: {
    label: 'Delivered',
    desc: 'Package successfully received by recipient.',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    step: 4,
  },
  cancelled: {
    label: 'Cancelled',
    desc: 'Order has been cancelled.',
    badge: 'bg-red-50 text-red-800 border-red-200',
    dot: 'bg-red-500',
    step: 0,
  },
};

export const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useStore();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchOrderDetails = async () => {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('customer_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      try {
        // Try user order endpoint
        const res = await fetch(`/api/orders/${id}`, { headers });
        const data = await res.json();

        if (data?.success && data?.data) {
          if (isMounted) setOrder(data.data);
          return;
        }

        // Try admin order endpoint if user has admin privileges or fallback search
        const adminRes = await fetch(`/api/admin/orders/${id}`, { headers });
        const adminData = await adminRes.json();
        if (adminData?.success && adminData?.data) {
          if (isMounted) setOrder(adminData.data);
          return;
        }

        // Check local store orders list
        const storeOrders = useStore.getState().orders || [];
        const localMatch = storeOrders.find(
          (o) => String(o.id) === String(id) || String(o.id).toLowerCase() === String(id).toLowerCase()
        );
        if (localMatch && isMounted) {
          setOrder(localMatch);
          return;
        }

        if (isMounted) {
          setError('Order not found or you do not have permission to view this order.');
        }
      } catch (err) {
        if (isMounted) {
          setError('Failed to connect to the order service. Please check your internet connection.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    if (id) {
      fetchOrderDetails();
    }
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handlePrint = () => {
    window.print();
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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-8 w-48 bg-gray-200 animate-pulse rounded-lg"></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            <div className="h-48 bg-gray-100 rounded-xl animate-pulse"></div>
            <div className="h-64 bg-gray-100 rounded-xl animate-pulse"></div>
          </div>
          <div className="lg:col-span-4 space-y-4">
            <div className="h-64 bg-gray-100 rounded-xl animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Order Record Not Found</h2>
        <p className="text-xs text-gray-500 leading-relaxed">
          {error || `Unable to locate order #${id}. Please ensure you are logged in to the correct customer account.`}
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className="px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-gray-800 transition"
          >
            Go to My Account
          </Link>
          <Link
            to="/"
            className="px-5 py-2.5 border border-gray-300 text-gray-700 text-xs font-bold uppercase tracking-wider rounded-md hover:bg-gray-100 transition"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const orderNum = order.order_number || order.orderNumber || order.id;
  const rawStatus = (order.status || 'pending').toLowerCase();
  const statusInfo = STATUS_CONFIG[rawStatus] || STATUS_CONFIG.pending;
  const payStatus = order.payment_status || order.paymentStatus || 'Pending';

  const payBadge =
    payStatus.toLowerCase() === 'paid'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : payStatus.toLowerCase() === 'failed'
      ? 'bg-red-50 text-red-800 border-red-200'
      : payStatus.toLowerCase() === 'refunded'
      ? 'bg-purple-50 text-purple-800 border-purple-200'
      : 'bg-amber-50 text-amber-800 border-amber-200';

  let shippingAddr = order.shipping_address || order.shippingAddress || {};
  if (typeof shippingAddr === 'string') {
    try {
      shippingAddr = JSON.parse(shippingAddr);
    } catch (_) {}
  }

  let billingAddr = order.billing_address || order.billingAddress || null;
  if (typeof billingAddr === 'string') {
    try {
      billingAddr = JSON.parse(billingAddr);
    } catch (_) {}
  }

  const invoiceId = order.invoice_id || order.invoiceId;
  const accountName =
    order.customer?.name ||
    (user?.name && (!order.user_id || String(user.id) === String(order.user_id)) ? user.name : null) ||
    shippingAddr.fullName ||
    shippingAddr.full_name ||
    'Guest Customer';
  const accountEmail =
    order.customer?.email ||
    (user?.email && (!order.user_id || String(user.id) === String(order.user_id)) ? user.email : null) ||
    order.contact_email ||
    order.contactEmail ||
    shippingAddr.email ||
    'N/A';
  const accountPhone =
    order.customer?.phone ||
    (user?.phone && (!order.user_id || String(user.id) === String(order.user_id)) ? user.phone : null) ||
    'Not provided';
  const isRegisteredAccount = Boolean(order.user_id || order.customer?.email || user);

  const shippingFullAddress = [
    shippingAddr.houseApartment ? shippingAddr.houseApartment : null,
    shippingAddr.streetAddress || shippingAddr.address || shippingAddr.street,
    shippingAddr.landmark ? `(Near: ${shippingAddr.landmark})` : null,
  ]
    .filter(Boolean)
    .join(', ') || shippingAddr.address || shippingAddr.street || 'Address on record';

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
    (!billingFullAddress &&
      !billingAddr.city &&
      !billingAddr.phone);

  const items = order.items || [];
  const subtotal = Number(order.subtotal ?? order.total_amount ?? 0);
  const discountAmount = Number(order.discount_amount ?? order.discountAmount ?? 0);
  const shippingFee = Number(order.shipping_fee ?? order.shippingFee ?? order.shipping ?? 0);
  const totalAmount = Number(order.total_amount ?? order.totalAmount ?? order.total ?? 0);
  const trackingNumber = order.tracking_id || order.trackingId;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
        <Link to="/" className="hover:text-black transition">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        <Link to="/dashboard" className="hover:text-black transition">
          My Account
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-gray-900 font-bold truncate">Order #{orderNum}</span>
      </nav>

      {/* Top Banner & Invoice Actions */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Customer Order
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${statusInfo.badge}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`}></span>
              <span>{statusInfo.label}</span>
            </span>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${payBadge}`}
            >
              <span>Payment: {payStatus}</span>
            </span>
            {invoiceId && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono font-bold border bg-gray-100 text-gray-800 border-gray-200">
                Invoice #{invoiceId}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
            Order #{orderNum}
          </h1>

          <p className="text-xs sm:text-sm text-gray-500">
            Placed on <strong className="text-gray-700">{formatDate(order.created_at || order.createdAt)}</strong> · Standard Delivery via {order.payment_method || 'Cash on Delivery'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => downloadOrderInvoicePdf(order)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-lg transition cursor-pointer shadow-sm"
          >
            <Download className="w-4 h-4" />
            <span>Download Invoice PDF</span>
          </button>

          <Link
            to={`/track-order?orderId=${orderNum}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition cursor-pointer shadow-sm"
          >
            <Truck className="w-4 h-4" />
            <span>Track Delivery</span>
          </Link>
        </div>
      </div>

      {/* Visual Tracking Progress Bar (If not cancelled) */}
      {rawStatus !== 'cancelled' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
            <Package className="w-4 h-4 text-gray-600" />
            <span>Delivery Status Journey</span>
          </h2>

          <div className="relative">
            {/* Horizontal Line */}
            <div className="hidden sm:block absolute top-1/2 left-0 right-0 h-1 bg-gray-100 -translate-y-1/2 z-0" />
            <div
              className="hidden sm:block absolute top-1/2 left-0 h-1 bg-emerald-500 -translate-y-1/2 z-0 transition-all duration-500"
              style={{
                width:
                  statusInfo.step === 1
                    ? '10%'
                    : statusInfo.step === 2
                    ? '40%'
                    : statusInfo.step === 3
                    ? '75%'
                    : '100%',
              }}
            />

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 relative z-10">
              {[
                { step: 1, title: 'Order Placed', desc: 'Received & Queued', icon: FileText },
                { step: 2, title: 'Processing', desc: 'Packaging & Quality Check', icon: Package },
                { step: 3, title: 'Dispatched', desc: 'Courier In Transit', icon: Truck },
                { step: 4, title: 'Delivered', desc: 'Received at Destination', icon: CheckCircle2 },
              ].map((st) => {
                const isPassed = statusInfo.step >= st.step;
                const isCurrent = statusInfo.step === st.step;
                const IconComp = st.icon;

                return (
                  <div
                    key={st.step}
                    className={`flex sm:flex-col items-center sm:text-center gap-3 sm:gap-2 p-3 sm:p-0 rounded-xl transition ${
                      isCurrent ? 'bg-emerald-50/60 sm:bg-transparent' : ''
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                        isPassed
                          ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                          : 'bg-gray-100 text-gray-400 border border-gray-200'
                      }`}
                    >
                      <IconComp className="w-5 h-5" />
                    </div>

                    <div>
                      <h4
                        className={`text-xs font-bold ${
                          isPassed ? 'text-gray-900' : 'text-gray-400'
                        }`}
                      >
                        {st.title}
                      </h4>
                      <p className="text-[11px] text-gray-500 hidden sm:block">{st.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {trackingNumber && (
            <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-600" />
                <span className="text-gray-600">Courier Tracking Number:</span>
                <span className="font-mono font-bold text-gray-900">{trackingNumber}</span>
              </div>
              <Link
                to={`/track-order?orderId=${orderNum}`}
                className="text-red-600 font-bold hover:underline flex items-center gap-1 self-start sm:self-auto"
              >
                <span>Live Courier Status</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Main Two-Column Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Line Items & Addresses (Span 8) */}
        <div className="lg:col-span-8 space-y-8">
          {/* Purchased Items Card */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/75 flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-gray-600" />
                <span>Purchased Crockery Items ({items.length})</span>
              </h3>
              <span className="text-xs text-gray-500">PKR Currency</span>
            </div>

            {items.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">
                No individual item details stored on this record.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {items.map((item, idx) => {
                  const title = item.product_name || item.name || item.title || `Item #${idx + 1}`;
                  const img =
                    item.product_image ||
                    item.image ||
                    item.imageUrl ||
                    (item.images && item.images[0]) ||
                    'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=200&q=80';
                  const unitPrice = parseFloat(item.price || item.unit_price) || 0;
                  const qty = parseInt(item.quantity, 10) || 1;
                  const lineTotal = unitPrice * qty;

                  return (
                    <div key={item.id || idx} className="p-4 sm:p-6 flex items-center gap-4 hover:bg-gray-50/40 transition">
                      <img
                        src={img}
                        alt={title}
                        className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl border border-gray-200 bg-gray-50 shrink-0"
                        onError={(e) => {
                          e.target.src =
                            'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=200&q=80';
                        }}
                      />

                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                          {title}
                        </h4>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Unit Price: {formatPrice(unitPrice)}
                        </p>
                        <p className="text-xs text-gray-500">Quantity: × {qty}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-sm sm:text-base font-extrabold text-gray-950 tabular-nums">
                          {formatPrice(lineTotal)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Contact Verification, Account Profile, Delivery & Billing Address Cards */}
          <div className="space-y-6">
            {/* Customer Account Profile Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-700" />
                  <span>Customer Account Profile</span>
                </h3>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    isRegisteredAccount
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-gray-100 text-gray-700 border-gray-200'
                  }`}
                >
                  {isRegisteredAccount ? 'Registered Account' : 'Guest Checkout'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-gray-400 block font-medium">Account Name:</span>
                  <span className="font-semibold text-gray-900 block mt-0.5">{accountName}</span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Account Email:</span>
                  <span className="font-semibold text-gray-800 block mt-0.5 truncate">{accountEmail}</span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Account Phone:</span>
                  <span className="font-semibold text-gray-900 block mt-0.5">{accountPhone}</span>
                </div>
              </div>
            </div>

            {/* Step 1 Contact Information Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-700" />
                  <span>Order Contact Information</span>
                </h3>
                {order.is_verified !== false && order.isVerified !== false ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>OTP Verified</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Unverified</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-400 block font-medium">Invoice & Notification Email:</span>
                  <span className="font-semibold text-blue-600 block mt-0.5">
                    {order.contact_email || order.contactEmail || shippingAddr.email || accountEmail}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block font-medium">Contact Phone (WhatsApp):</span>
                  <span className="font-semibold text-gray-900 block mt-0.5">
                    {order.contact_phone || order.contactPhone || 'Not provided'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Shipping Address */}
              <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2 border-b border-gray-100 pb-3">
                  <MapPin className="w-4 h-4 text-red-600" />
                  <span>Shipping Delivery Address</span>
                </h3>

                <div className="text-xs text-gray-700 space-y-1">
                  <p className="font-bold text-gray-950 text-sm">
                    {shippingAddr.fullName || shippingAddr.full_name || accountName}
                  </p>
                  <p className="leading-relaxed">
                    {shippingAddr.address || shippingFullAddress}
                  </p>
                  <p>
                    {[
                      shippingAddr.city,
                      shippingAddr.province,
                      shippingAddr.postal_code || shippingAddr.postalCode,
                      shippingAddr.country || 'Pakistan',
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  <p className="pt-2 font-medium text-gray-900 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-gray-500" />
                    <span>Phone: {shippingAddr.phone || order.step2_phone || order.contact_phone || order.contactPhone || accountPhone}</span>
                  </p>
                </div>

                {shippingAddr.special_instructions && (
                  <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-lg text-xs text-amber-900">
                    <strong>Delivery Instructions:</strong> {shippingAddr.special_instructions}
                  </div>
                )}
              </div>

              {/* Billing Address */}
              <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-gray-600" />
                    <span>Billing Address</span>
                  </h3>
                  {isBillingSameAsShipping && (
                    <span className="text-[11px] text-gray-400 font-medium">Same as Shipping</span>
                  )}
                </div>

                {!isBillingSameAsShipping ? (
                  <div className="text-xs text-gray-700 space-y-1">
                    <p className="font-bold text-gray-950 text-sm">
                      {billingAddr.fullName || billingAddr.full_name || accountName}
                    </p>
                    <p className="leading-relaxed">{billingAddr.address || billingFullAddress}</p>
                    <p>
                      {[
                        billingAddr.city,
                        billingAddr.province,
                        billingAddr.postal_code || billingAddr.postalCode,
                        billingAddr.country || 'Pakistan',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    <p className="pt-2 font-medium text-gray-900 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-gray-500" />
                      <span>Phone: {billingAddr.phone || shippingAddr.phone || accountPhone}</span>
                    </p>
                  </div>
                ) : (
                  <div className="text-xs text-gray-700 space-y-1">
                    <p className="font-bold text-gray-950 text-sm">
                      {shippingAddr.fullName || shippingAddr.full_name || accountName}
                    </p>
                    <p className="leading-relaxed">{shippingAddr.address || shippingFullAddress}</p>
                    <p>
                      {[
                        shippingAddr.city,
                        shippingAddr.province,
                        shippingAddr.postal_code || shippingAddr.postalCode,
                        shippingAddr.country || 'Pakistan',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                    <p className="pt-2 font-medium text-gray-900 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-gray-500" />
                      <span>Phone: {shippingAddr.phone || order.step2_phone || accountPhone}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Financial Breakdown & Payment Info (Span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Order Summary Card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5">
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider border-b border-gray-100 pb-3">
              Financial Summary
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Items Subtotal:</span>
                <span className="font-bold text-gray-900">{formatPrice(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Discount Applied:</span>
                  </span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between text-gray-600">
                <span>Delivery Charges:</span>
                <span className="font-bold text-gray-900">
                  {shippingFee > 0 ? formatPrice(shippingFee) : 'FREE'}
                </span>
              </div>

              <div className="pt-3 border-t border-gray-100 flex justify-between text-sm font-extrabold text-gray-950">
                <span>Total Amount:</span>
                <span className="text-base text-red-600">{formatPrice(totalAmount)}</span>
              </div>
            </div>

            {/* Payment Method Badge */}
            <div className="pt-4 border-t border-gray-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Payment Method:</span>
                <span className="font-bold text-gray-800 uppercase px-2.5 py-1 bg-gray-100 rounded-md">
                  {order.payment_method || order.paymentMethod || 'Cash on Delivery'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-500">Payment Status:</span>
                <span className={`font-bold px-2.5 py-1 rounded-md border ${payBadge}`}>
                  {payStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Return to Account Action */}
          <Link
            to="/dashboard"
            className="w-full py-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-900 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-2xs transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to My Account</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
export default OrderDetailPage;
