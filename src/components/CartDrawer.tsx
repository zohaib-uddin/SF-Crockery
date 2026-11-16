import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice, FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../utils/formatters.ts';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setCartOpen,
    removeFromCart,
    updateQuantity,
    getCartTotal,
    clearCart,
  } = useStore();

  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [checkoutComplete, setCheckoutComplete] = useState(false);

  if (!isCartOpen) return null;

  const rawTotal = getCartTotal();
  const discountAmount = Math.round(rawTotal * couponDiscount);
  const finalTotal = Math.max(0, rawTotal - discountAmount);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - finalTotal);
  const freeDeliveryProgress = Math.min(100, (finalTotal / FREE_DELIVERY_THRESHOLD) * 100);

  const applyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (couponCode.trim().toUpperCase() === 'SMC10') {
      setCouponDiscount(0.10);
      setCouponMessage('10% Discount Coupon Applied!');
    } else {
      setCouponMessage('Invalid code. Try "SMC10" for 10% off.');
    }
  };

  const handleCheckout = () => {
    setCheckoutComplete(true);
    setTimeout(() => {
      clearCart();
      setCheckoutComplete(false);
      setCartOpen(false);
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={() => setCartOpen(false)}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-gray-900" />
              <h2 className="text-base font-bold text-gray-900">Your Shopping Cart</h2>
              <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 rounded-full text-gray-600">
                {cart.length} {cart.length === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              onClick={() => setCartOpen(false)}
              className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 hover:text-black transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Delivery Bar inside Cart */}
          <div className="bg-amber-50 px-4 py-3 border-b border-amber-100 text-xs text-amber-900">
            {remainingForFree > 0 ? (
              <div>
                <p className="font-medium">
                  Add <strong className="font-bold">{formatPrice(remainingForFree)}</strong> more to enjoy <strong>Free Delivery</strong>!
                </p>
                <div className="w-full bg-amber-200/60 rounded-full h-1.5 mt-2 overflow-hidden">
                  <div
                    className="bg-amber-600 h-full rounded-full transition-all duration-300"
                    style={{ width: `${freeDeliveryProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>You've unlocked FREE Nationwide Shipping!</span>
              </div>
            )}
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {checkoutComplete ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Order Placed Successfully!</h3>
                <p className="text-xs text-gray-500 max-w-xs">
                  Thank you for shopping at SM Crockery. Your order has been placed with Cash On Delivery. Our representative will contact you for shipping confirmation.
                </p>
              </div>
            ) : cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900">Your cart is empty</h3>
                  <p className="text-xs text-gray-500 mt-1 max-w-xs">
                    Explore our kitchen and crockery collections and discover great dining accessories.
                  </p>
                </div>
                <button
                  onClick={() => setCartOpen(false)}
                  className="px-5 py-2.5 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-md transition-colors"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="flex gap-3 pb-4 border-b border-gray-100 last:border-b-0"
                >
                  <img
                    src={item.product.imageUrl || item.product.image}
                    alt={item.product.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-cover rounded-md bg-gray-50 shrink-0 border border-gray-100"
                  />
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-semibold text-gray-900 line-clamp-1">
                          {item.product.title || item.product.name}
                        </h4>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-gray-400 hover:text-red-500 p-0.5 transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-[11px] text-gray-500">
                        {item.product.category}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-gray-200 rounded-md bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="p-1 text-gray-600 hover:text-black hover:bg-gray-100 rounded-l transition-colors cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-gray-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= (typeof item.product.stockQuantity === 'number' ? item.product.stockQuantity : 999)}
                          onClick={() => {
                            const max = typeof item.product.stockQuantity === 'number' ? item.product.stockQuantity : 999;
                            if (item.quantity < max) {
                              updateQuantity(item.product.id, item.quantity + 1);
                            }
                          }}
                          className="p-1 text-gray-600 hover:text-black hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed rounded-r transition-colors cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Line Item Total */}
                      <span className="text-xs font-bold text-gray-950 tabular-nums">
                        {formatPrice(item.product.discountedPrice * item.quantity)}
                      </span>
                    </div>
                    {item.quantity >= (typeof item.product.stockQuantity === 'number' ? item.product.stockQuantity : 999) && (
                      <span className="text-[10px] text-red-600 font-semibold mt-1">
                        You are out of stock (Max {item.product.stockQuantity})
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout Action */}
          {cart.length > 0 && !checkoutComplete && (
            <div className="p-4 sm:p-5 border-t border-gray-100 bg-gray-50/50 space-y-3">
              {/* Promo Code Form */}
              <form onSubmit={applyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Promo Code (e.g. SMC10)"
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold bg-gray-800 hover:bg-black text-white rounded transition-colors"
                >
                  Apply
                </button>
              </form>
              {couponMessage && (
                <p className={`text-[11px] ${couponDiscount > 0 ? 'text-emerald-600 font-semibold' : 'text-red-500'}`}>
                  {couponMessage}
                </p>
              )}

              {/* Price Breakdown */}
              <div className="space-y-1.5 text-xs text-gray-600 pt-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-900 tabular-nums">{formatPrice(rawTotal)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount (10%)</span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Charges</span>
                  <span className="font-semibold text-gray-900">
                    {finalTotal >= FREE_DELIVERY_THRESHOLD ? (
                      <span className="text-emerald-600 uppercase font-bold">FREE</span>
                    ) : (
                      formatPrice(STANDARD_DELIVERY_FEE)
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-gray-950 pt-2 border-t border-gray-200">
                  <span>Total Amount</span>
                  <span className="tabular-nums">
                    {formatPrice(finalTotal + (finalTotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE))}
                  </span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                onClick={handleCheckout}
                className="w-full bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white py-3 rounded-md font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
