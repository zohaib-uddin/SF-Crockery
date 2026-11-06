import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Truck,
  CreditCard,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  Package,
  MapPin,
  Lock,
  Phone
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '../utils/formatters.ts';

export const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, getCartTotal, placeOrder, user } = useStore();

  // Multi-step: 1 = Shipping, 2 = Payment, 3 = Confirmation
  const [currentStep, setCurrentStep] = useState(1);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Shipping Form State
  const [shippingData, setShippingData] = useState({
    fullName: user?.name || 'Zohaib Uddin',
    phone: user?.phone || '+92 305 7157770',
    email: user?.email || 'zohaibuddin3768@gmail.com',
    address: user?.address || 'Dhedhi Business Avenue, SITE Area',
    city: user?.city || 'Karachi',
    postalCode: '75700',
    province: 'Sindh',
  });

  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);

  const subtotal = getCartTotal();
  const shippingFee = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : 250;
  const discountAmount = Math.round(subtotal * appliedDiscount);
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  const handleShippingSubmit = (e) => {
    e.preventDefault();
    setCurrentStep(2); // Advance to Payment
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlaceOrder = () => {
    const order = placeOrder(shippingData, paymentMethod);
    setConfirmedOrder(order);
    setCurrentStep(4); // Advance to Confirmation
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Step 4: Confirmation Page Screen
  if (currentStep === 4 && confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 text-center">
        <div className="w-18 h-18 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5 shadow-sm">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <span className="text-xs font-bold uppercase tracking-widest text-emerald-700">Order Confirmed</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 mt-1 mb-2 tracking-tight">
          Thank you for your order!
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto mb-8">
          Your order has been placed with <strong>{confirmedOrder.paymentMethod}</strong>. We've sent a detailed confirmation receipt to <strong>{confirmedOrder.shippingAddress.email}</strong>.
        </p>

        {/* Order Details Card */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 sm:p-8 text-left mb-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
            <div>
              <p className="text-xs text-gray-500">Order Number</p>
              <p className="text-lg font-mono font-extrabold text-gray-900">{confirmedOrder.id}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Date</p>
              <p className="text-sm font-semibold text-gray-900">{confirmedOrder.date}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Amount</p>
              <p className="text-lg font-bold text-gray-950">{formatPrice(confirmedOrder.total)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-gray-600">
            <div>
              <h4 className="font-bold text-gray-900 mb-1">Shipping Address</h4>
              <p className="font-semibold text-gray-800">{confirmedOrder.shippingAddress.fullName}</p>
              <p>{confirmedOrder.shippingAddress.address}</p>
              <p>{confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.province} {confirmedOrder.shippingAddress.postalCode}</p>
              <p className="mt-1 font-medium text-gray-800">Phone: {confirmedOrder.shippingAddress.phone}</p>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-1">Estimated Delivery</h4>
              <p className="font-medium text-gray-800">2 – 4 Working Days via Trax / TCS</p>
              <p className="text-[11px] text-gray-500 mt-1">Multi-layer reinforced bubble packaging guaranteed.</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className="w-full sm:w-auto px-6 py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-lg transition-colors"
          >
            Track in My Orders
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto px-6 py-3 border border-gray-300 hover:bg-gray-50 text-gray-800 text-xs font-bold rounded-lg transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  // If cart is empty and not on confirmation
  if (cart.length === 0 && currentStep !== 4) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
          <Package className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Your Cart is Empty</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Add some beautiful dining sets, glassware, or kitchen accessories before proceeding to checkout.
        </p>
        <Link
          to="/"
          className="inline-block mt-2 px-6 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-gray-800 transition-colors"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* 1. Step Indicator Bar: Cart → Shipping → Payment → Confirmation */}
      <div className="max-w-2xl mx-auto mb-10">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
          {/* Step 1: Cart */}
          <div className="flex items-center gap-1.5 text-gray-400">
            <span className="w-6 h-6 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center text-[11px] font-bold">1</span>
            <span>Cart</span>
          </div>

          <div className="flex-1 h-0.5 mx-2 bg-gray-200" />

          {/* Step 2: Shipping */}
          <div className={`flex items-center gap-1.5 ${currentStep >= 1 ? 'text-black' : 'text-gray-400'}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
              currentStep === 1 ? 'bg-red-600 text-white shadow-2xs' : 'bg-black text-white'
            }`}>
              2
            </span>
            <span className={currentStep === 1 ? 'text-red-600 font-extrabold' : ''}>Shipping</span>
          </div>

          <div className={`flex-1 h-0.5 mx-2 ${currentStep >= 2 ? 'bg-black' : 'bg-gray-200'}`} />

          {/* Step 3: Payment */}
          <div className={`flex items-center gap-1.5 ${currentStep >= 2 ? 'text-black' : 'text-gray-400'}`}>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
              currentStep === 2 ? 'bg-red-600 text-white shadow-2xs' : currentStep > 2 ? 'bg-black text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              3
            </span>
            <span className={currentStep === 2 ? 'text-red-600 font-extrabold' : ''}>Payment</span>
          </div>

          <div className={`flex-1 h-0.5 mx-2 ${currentStep >= 3 ? 'bg-black' : 'bg-gray-200'}`} />

          {/* Step 4: Confirmation */}
          <div className="flex items-center gap-1.5 text-gray-400">
            <span className="w-6 h-6 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center text-[11px] font-bold">4</span>
            <span>Confirmation</span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Checkout Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column (Forms): Step 1 Shipping or Step 2 Payment */}
        <div className="lg:col-span-7 space-y-6">
          {currentStep === 1 && (
            <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-bold text-gray-950 uppercase tracking-wide mb-1 flex items-center gap-2">
                <Truck className="w-5 h-5 text-gray-900" />
                <span>Shipping Address</span>
              </h2>
              <p className="text-xs text-gray-500 mb-6">
                Enter where you would like your crockery parcel safely delivered.
              </p>

              <form onSubmit={handleShippingSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={shippingData.fullName}
                      onChange={(e) => setShippingData({ ...shippingData, fullName: e.target.value })}
                      placeholder="e.g. Zohaib Uddin"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number (WhatsApp) *</label>
                    <input
                      type="tel"
                      required
                      value={shippingData.phone}
                      onChange={(e) => setShippingData({ ...shippingData, phone: e.target.value })}
                      placeholder="0305-7157770"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={shippingData.email}
                    onChange={(e) => setShippingData({ ...shippingData, email: e.target.value })}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                {/* Street Address */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Street Address / House # *</label>
                  <input
                    type="text"
                    required
                    value={shippingData.address}
                    onChange={(e) => setShippingData({ ...shippingData, address: e.target.value })}
                    placeholder="House/Apartment #, Street name, Area"
                    className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* City */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={shippingData.city}
                      onChange={(e) => setShippingData({ ...shippingData, city: e.target.value })}
                      placeholder="Karachi"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>

                  {/* Province */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Province *</label>
                    <select
                      value={shippingData.province}
                      onChange={(e) => setShippingData({ ...shippingData, province: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    >
                      <option value="Sindh">Sindh</option>
                      <option value="Punjab">Punjab</option>
                      <option value="Khyber Pakhtunkhwa">KPK</option>
                      <option value="Balochistan">Balochistan</option>
                      <option value="Islamabad Capital">Islamabad</option>
                    </select>
                  </div>

                  {/* Postal Code */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={shippingData.postalCode}
                      onChange={(e) => setShippingData({ ...shippingData, postalCode: e.target.value })}
                      placeholder="75700"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                </div>

                {/* Continue to Payment button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    className="w-full py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <span>Continue to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {currentStep === 2 && (
            <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <button
                  onClick={() => setCurrentStep(1)}
                  className="text-xs font-bold text-gray-500 hover:text-black mb-3 inline-flex items-center gap-1"
                >
                  ← Edit Shipping Address
                </button>
                <h2 className="text-lg font-bold text-gray-950 uppercase tracking-wide mb-1 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-gray-900" />
                  <span>Payment Options</span>
                </h2>
                <p className="text-xs text-gray-500">
                  Select your preferred payment method.
                </p>
              </div>

              {/* Payment Radio Options */}
              <div className="space-y-3">
                {/* Cash on Delivery (Default Selected) */}
                <label className={`block border rounded-xl p-4 cursor-pointer transition-all ${
                  paymentMethod === 'Cash on Delivery'
                    ? 'border-black bg-gray-50/70 ring-1 ring-black'
                    : 'border-gray-200 hover:border-gray-300'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'Cash on Delivery'}
                        onChange={() => setPaymentMethod('Cash on Delivery')}
                        className="w-4 h-4 text-black accent-black focus:ring-black cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-900 block">Cash on Delivery (COD)</span>
                        <span className="text-[11px] text-gray-500">Pay cash directly to the courier upon delivery at your doorstep</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Recommended
                    </span>
                  </div>
                </label>

                {/* Online Payment (Disabled with Coming Soon badge) */}
                <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50 opacity-60 cursor-not-allowed">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        disabled
                        className="w-4 h-4 text-gray-300"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-700 block">Credit / Debit Card & 1Link</span>
                        <span className="text-[11px] text-gray-400">Visa, Mastercard, PayPak, EasyPaisa, JazzCash</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 bg-gray-200 px-2 py-0.5 rounded uppercase tracking-wider">
                      Coming Soon
                    </span>
                  </div>
                </div>
              </div>

              {/* Security & Trust notice */}
              <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-lg flex items-center gap-2.5 text-xs text-blue-900">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                <span>
                  100% Risk-Free: Inspect the parcel exterior with the courier. 7-Day transit breakage warranty included.
                </span>
              </div>

              {/* Place Order Button with Total */}
              <button
                onClick={handlePlaceOrder}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-[0.99]"
              >
                <span>Place Order · {formatPrice(totalAmount)}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Cart Summary Sidebar */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 shadow-sm sticky top-24 space-y-5">
            <h3 className="text-sm font-bold text-gray-950 uppercase tracking-wider border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>Order Summary</span>
              <span className="text-xs font-semibold text-gray-500">{cart.length} item{cart.length === 1 ? '' : 's'}</span>
            </h3>

            {/* Itemized List */}
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1 divide-y divide-gray-100">
              {cart.map((item) => (
                <div key={item.product.id} className="pt-3 first:pt-0 flex items-center gap-3">
                  <div className="relative w-12 h-12 bg-gray-50 rounded border border-gray-200 shrink-0 overflow-hidden">
                    <img
                      src={item.product.imageUrl || item.product.image}
                      alt={item.product.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute -top-1 -right-1 bg-black text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold text-gray-900 truncate">
                      {item.product.title || item.product.name}
                    </h4>
                    <p className="text-[11px] text-gray-400">{item.product.category}</p>
                  </div>
                  <span className="text-xs font-bold text-gray-950 tabular-nums">
                    {formatPrice(item.product.discountedPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-2 text-xs text-gray-600 border-t border-gray-100 pt-4">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900 tabular-nums">{formatPrice(subtotal)}</span>
              </div>

              <div className="flex justify-between items-center">
                <span>Shipping Cost</span>
                <span className="font-semibold text-gray-900">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-700 font-bold uppercase">FREE</span>
                  ) : (
                    formatPrice(shippingFee)
                  )}
                </span>
              </div>

              {shippingFee > 0 && (
                <p className="text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded">
                  Tip: Add {formatPrice(FREE_DELIVERY_THRESHOLD - subtotal)} more for Free Shipping!
                </p>
              )}

              <div className="flex justify-between items-baseline text-sm font-bold text-gray-950 pt-2 border-t border-gray-200">
                <span>Total Amount</span>
                <span className="text-base text-gray-950 tabular-nums">{formatPrice(totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default CheckoutPage;
