import React, { useState, useEffect } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import {
  Compass,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Search,
  ChevronRight,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice } from '../utils/formatters.ts';

export const TrackOrderPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, orders, fetchUserOrders } = useStore();

  const [searchId, setSearchId] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (user) {
      fetchUserOrders();
    }
  }, [user]);

  // Read URL query parameter: ?orderId=SMC-12345 or ?id=SMC-12345
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const queryId = params.get('orderId') || params.get('id');

    if (queryId && orders.length > 0) {
      const match = orders.find(
        (o) => String(o.id).toLowerCase() === queryId.toLowerCase() ||
               String(o.orderNumber).toLowerCase() === queryId.toLowerCase()
      );
      if (match) {
        setSelectedOrder(match);
        setSearchId(match.id);
        return;
      }
    }

    if (orders.length > 0 && !selectedOrder) {
      setSelectedOrder(orders[0]);
      setSearchId(orders[0].id);
    }
  }, [orders, location.search]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center mx-auto">
          <Compass className="w-8 h-8 text-red-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Sign In to Track Orders</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          To protect customer privacy and security, live parcel tracking is restricted to authenticated customer accounts.
        </p>
        <div className="pt-2">
          <Link
            to="/login"
            className="inline-block px-6 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-gray-800 transition-colors shadow-sm"
          >
            Sign In to Track
          </Link>
        </div>
      </div>
    );
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchError('');
    if (!searchId.trim()) return;

    const match = orders.find(
      (o) =>
        String(o.id).toLowerCase().includes(searchId.trim().toLowerCase()) ||
        String(o.orderNumber || '').toLowerCase().includes(searchId.trim().toLowerCase())
    );

    if (match) {
      setSelectedOrder(match);
    } else {
      setSearchError(`No order found matching "${searchId}" in your account.`);
    }
  };

  // Fetch complete consignment details if items are not yet populated
  useEffect(() => {
    if (selectedOrder && (!selectedOrder.items || selectedOrder.items.length === 0)) {
      const token = localStorage.getItem('customer_token');
      if (token) {
        fetch(`/api/orders/${selectedOrder.id || selectedOrder.orderNumber}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => r.json())
          .then((res) => {
            if (res?.success && res?.data) {
              const raw = res.data;
              const items = Array.isArray(raw.items)
                ? raw.items.map((it) => ({
                    product: {
                      id: String(it.product_id || it.productId || '1'),
                      title: it.product_name || it.name || 'Crockery Item',
                      discountedPrice: Number(it.price || 0),
                      imageUrl: it.product_image || it.imageUrl || '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg',
                    },
                    quantity: Number(it.quantity || 1),
                  }))
                : [];
              setSelectedOrder((prev) => ({
                ...prev,
                items,
                trackingNumber: raw.tracking_id || raw.trackingNumber || prev.trackingNumber || undefined,
              }));
            }
          })
          .catch(() => {});
      }
    }
  }, [selectedOrder?.id]);

  // Timeline Steps: 'pending' stays on Step 1 (Order Placed)
  const getTimelineStep = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'delivered') return 4;
    if (s === 'shipped') return 3;
    if (s === 'processing') return 2;
    return 1;
  };

  const currentStepNum = selectedOrder ? getTimelineStep(selectedOrder.status) : 1;

  const timelineSteps = [
    {
      step: 1,
      title: 'Order Placed',
      desc: 'Order confirmed and registered in system',
      icon: Clock,
      date: selectedOrder?.date || 'Confirmed',
    },
    {
      step: 2,
      title: 'Processing & Bubble Packing',
      desc: 'Inspected for scratches & packed in 5-layer safety wrap',
      icon: Package,
      date: currentStepNum >= 2 ? 'Warehouse Karachi' : 'Pending Warehouse Dispatch',
    },
    {
      step: 3,
      title: 'Dispatched with Courier',
      desc: `In transit via ${selectedOrder?.courier || 'TCS Express'}`,
      icon: Truck,
      date: selectedOrder?.trackingNumber ? `ID: ${selectedOrder.trackingNumber}` : 'Awaiting Tracking ID',
    },
    {
      step: 4,
      title: 'Delivered',
      desc: 'Handed over safely at doorstep',
      icon: CheckCircle2,
      date: currentStepNum === 4 ? 'Delivered' : 'Estimated 2-4 Days',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
            <Link to="/" className="hover:text-black">Home</Link>
            <ChevronRight className="w-3 h-3 text-gray-300 shrink-0" />
            <Link to="/dashboard" className="hover:text-black">Dashboard</Link>
            <ChevronRight className="w-3 h-3 text-gray-300 shrink-0" />
            <span className="text-gray-900 font-bold">Track Shipment</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-red-600" />
            <span>Live Parcel Tracking</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Real-time delivery progress with TCS / Trax courier and fragile packaging status.
          </p>
        </div>

        {/* Order Search & Selector */}
        <div className="max-w-sm w-full space-y-1.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchId}
                onChange={(e) => {
                  setSearchId(e.target.value);
                  if (searchError) setSearchError('');
                }}
                placeholder="Search Order # (e.g. SMC-)"
                className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
              />
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              Track
            </button>
          </form>
          {searchError && (
            <p className="text-[11px] text-red-600 font-medium">{searchError}</p>
          )}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="p-12 text-center bg-white border border-gray-200 rounded-2xl space-y-3">
          <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
            <Package className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-gray-900">No Orders in Your Account</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            You don't have any placed orders yet. Once you make a purchase, you can follow its live journey right here.
          </p>
          <Link
            to="/"
            className="inline-block mt-2 px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-gray-800"
          >
            Explore Catalog
          </Link>
        </div>
      ) : !selectedOrder ? (
        <div className="p-8 text-center bg-white border border-gray-200 rounded-xl text-xs text-gray-500">
          Select an order to track.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Order Selector Bar if multiple orders */}
          {orders.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
              <span className="text-xs font-bold text-gray-500 shrink-0">Your Orders:</span>
              {orders.map((ord) => (
                <button
                  key={ord.id}
                  onClick={() => {
                    setSelectedOrder(ord);
                    setSearchId(ord.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all shrink-0 cursor-pointer ${
                    selectedOrder.id === ord.id
                      ? 'bg-black text-white shadow-xs'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
                  }`}
                >
                  {ord.id} ({ord.status})
                </button>
              ))}
            </div>
          )}

          {/* Top Status Banner */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-red-600 block">
                  Consignment #{selectedOrder.id}
                </span>
                <h2 className="text-xl font-extrabold text-gray-950 mt-0.5">
                  Status: {selectedOrder.status}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs">
                  <span className="text-gray-500">Courier: </span>
                  <span className="font-bold text-gray-900">{selectedOrder.courier || 'TCS Express'}</span>
                </div>
                <div className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs">
                  <span className="text-gray-500">Tracking Code: </span>
                  <span className="font-mono font-bold text-gray-900">{selectedOrder.trackingNumber || 'N/A'}</span>
                </div>
                <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 font-bold">
                  Payment: {selectedOrder.paymentStatus || 'Pending'}
                </div>
              </div>
            </div>

            {/* Interactive Timeline */}
            <div className="py-4">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 relative">
                {timelineSteps.map((stepItem, idx) => {
                  const isCompleted = currentStepNum >= stepItem.step;
                  const isCurrent = currentStepNum === stepItem.step;
                  const Icon = stepItem.icon;

                  return (
                    <div key={stepItem.step} className="relative flex flex-col items-start sm:items-center text-left sm:text-center space-y-2">
                      {/* Circle Icon */}
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                          isCompleted
                            ? 'bg-black text-white ring-4 ring-gray-100'
                            : 'bg-gray-100 text-gray-400'
                        } ${isCurrent ? 'ring-red-100 bg-red-600 text-white animate-pulse' : ''}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>

                      {/* Content */}
                      <div>
                        <h4 className={`text-xs font-bold ${isCompleted ? 'text-gray-950' : 'text-gray-400'}`}>
                          {stepItem.title}
                        </h4>
                        <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">
                          {stepItem.desc}
                        </p>
                        <span className="inline-block mt-1 text-[10px] font-semibold text-gray-400 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                          {stepItem.date}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Details 2-Column: Delivery Information & Order Items */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            {/* Delivery & Security Card (Span 5) */}
            <div className="md:col-span-5 bg-white border border-gray-200 rounded-2xl p-6 space-y-5 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-950 border-b border-gray-100 pb-3">
                Shipping Destination
              </h3>

              <div className="space-y-3 text-xs text-gray-700">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-gray-950">{selectedOrder.shippingAddress?.fullName}</p>
                    <p>{selectedOrder.shippingAddress?.address}</p>
                    <p>
                      {selectedOrder.shippingAddress?.city}
                      {selectedOrder.shippingAddress?.province ? `, ${selectedOrder.shippingAddress?.province}` : ''}
                      {selectedOrder.shippingAddress?.postalCode ? ` - ${selectedOrder.shippingAddress?.postalCode}` : ''}
                    </p>
                    <p className="mt-1 font-semibold text-gray-900">Phone: {selectedOrder.shippingAddress?.phone}</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-[11px]">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>Fragile Goods Transit Protection Guaranteed</span>
                  </div>
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    Every delicate ceramic piece, glass dispenser, and wooden accessory is individually inspected and insulated with protective shock-absorbent cushioning.
                  </p>
                </div>
              </div>
            </div>

            {/* Consignment Items & Total (Span 7) */}
            <div className="md:col-span-7 bg-white border border-gray-200 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-950">
                  Consignment Items ({selectedOrder.items?.length || 0})
                </h3>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-gray-900 block">
                    Total: {formatPrice(selectedOrder.total)}
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium">
                    Delivery: {(selectedOrder.shipping ?? 0) === 0 ? 'FREE' : formatPrice(selectedOrder.shipping)}
                  </span>
                </div>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto divide-y divide-gray-100 pr-1">
                {selectedOrder.items && selectedOrder.items.length > 0 ? (
                  selectedOrder.items.map((it, idx) => (
                    <div key={idx} className="pt-3 first:pt-0 flex items-center gap-3">
                      <img
                        src={it.product.imageUrl || it.product.image}
                        alt={it.product.title}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-lg object-cover border border-gray-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-gray-900 truncate">{it.product.title}</h4>
                        <p className="text-[11px] text-gray-500">
                          Qty: {it.quantity} × {formatPrice(it.product.discountedPrice)}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-gray-950 tabular-nums">
                        {formatPrice(it.product.discountedPrice * it.quantity)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-500 py-4">Items safely recorded with consignment order.</p>
                )}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                <span>Payment Method: <strong>{selectedOrder.paymentMethod}</strong></span>
                <Link
                  to="/dashboard"
                  className="font-bold text-black hover:underline"
                >
                  View Full Dashboard →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default TrackOrderPage;
