import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice, FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../utils/formatters.ts';

export const CartSidebar = () => {
  const navigate = useNavigate();
  const {
    cart,
    products,
    isCartOpen,
    setCartOpen,
    addToCart,
    removeFromCart,
    updateQuantity,
    getCartTotal,
    clearCart,
    addToast
  } = useStore();

  const [checkoutNotice, setCheckoutNotice] = useState(false);
  const carouselRef = useRef(null);

  // Recommendations: products not currently in cart
  const recommendations = (products || [])
    .filter((p) => !cart.some((ci) => String(ci.product.id) === String(p.id)))
    .slice(0, 8);

  // Auto-scroll recommendations carousel horizontally every 3.5 seconds
  useEffect(() => {
    if (!isCartOpen || recommendations.length === 0) return;

    const interval = setInterval(() => {
      if (carouselRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          carouselRef.current.scrollBy({ left: 160, behavior: 'smooth' });
        }
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [isCartOpen, recommendations.length]);

  const handleScrollCarousel = (direction) => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -180 : 180,
        behavior: 'smooth',
      });
    }
  };

  if (!isCartOpen) return null;

  const total = getCartTotal();
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - total);

  const handleCheckout = () => {
    setCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop Overlay (fixed inset-0 bg-black/50) */}
      <div
        onClick={() => setCartOpen(false)}
        className="fixed inset-0 bg-black/50 backdrop-blur-2xs transition-opacity duration-300 animate-in fade-in"
      />

      {/* Slide-In Panel (fixed right-0 top-0 h-full w-80 md:w-96 bg-white shadow-2xl z-50) */}
      <div className="fixed right-0 top-0 h-full w-80 md:w-96 bg-white shadow-2xl z-50 flex flex-col justify-between animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-gray-900" />
            <h2 className="text-sm sm:text-base font-bold text-gray-900 uppercase tracking-wide">
              Shopping Cart
            </h2>
            <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
              {cart.reduce((sum, item) => sum + item.quantity, 0)}
            </span>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            className="p-1.5 rounded-full text-gray-500 hover:text-black hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Bar Banner */}
        {cart.length > 0 && !checkoutNotice && (
          <div className="bg-amber-50 px-4 py-2.5 border-b border-amber-100 text-xs text-amber-900">
            {remainingForFree > 0 ? (
              <p className="font-medium text-[11px] sm:text-xs">
                Add <strong className="font-bold">{formatPrice(remainingForFree)}</strong> more for <strong>Free Delivery</strong>!
              </p>
            ) : (
              <p className="font-semibold text-emerald-800 text-[11px] sm:text-xs flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>You've unlocked FREE Delivery across Pakistan!</span>
              </p>
            )}
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {checkoutNotice ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-gray-900">Thank You!</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Your Cash On Delivery order has been registered. Our representative will contact you for shipping confirmation.
              </p>
            </div>
          ) : cart.length === 0 ? (
            /* Strict Requirement: Empty State */
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center">
                <ShoppingBag className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-bold text-gray-800 tracking-wider">
                  NO PRODUCTS IN THE CART.
                </h3>
                <p className="text-xs text-gray-500 max-w-xs">
                  Discover our premium dinner sets, glassware, and kitchen accessories.
                </p>
              </div>

              {/* Primary Outline Button */}
              <button
                onClick={() => setCartOpen(false)}
                className="mt-3 px-6 py-2.5 border-2 border-black text-black hover:bg-black hover:text-white text-xs font-bold uppercase tracking-wider rounded-md transition-all cursor-pointer"
              >
                Return To Shop
              </button>
            </div>
          ) : (
            /* Items List */
            cart.map((item) => {
              const maxStock = typeof item.product.stockQuantity === 'number' ? item.product.stockQuantity : 999;
              return (
                <div
                  key={item.product.id}
                  className="flex gap-3 pb-4 border-b border-gray-100 last:border-b-0"
                >
                  <img
                    src={item.product.imageUrl || item.product.image}
                    alt={item.product.title || item.product.name}
                    referrerPolicy="no-referrer"
                    onClick={() => {
                      setCartOpen(false);
                      navigate(`/product/${item.product.slug || item.product.id}`);
                    }}
                    className="w-16 h-16 object-cover rounded-md bg-gray-50 shrink-0 border border-gray-100 cursor-pointer hover:opacity-90 transition-opacity"
                  />

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <h4
                          onClick={() => {
                            setCartOpen(false);
                            navigate(`/product/${item.product.slug || item.product.id}`);
                          }}
                          className="text-xs font-semibold text-gray-900 line-clamp-1 cursor-pointer hover:text-red-600 transition-colors"
                        >
                          {item.product.title || item.product.name}
                        </h4>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-gray-400 hover:text-red-500 p-0.5 transition-colors cursor-pointer"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-[10px] text-gray-500">
                        {item.product.category}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-gray-200 rounded bg-white">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="p-1 text-gray-600 hover:text-black hover:bg-gray-100 transition-colors cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold text-gray-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.quantity < maxStock) {
                              updateQuantity(item.product.id, item.quantity + 1);
                            } else {
                              addToast(`You are out of stock — Max stock (${maxStock}) reached`, 'error');
                            }
                          }}
                          className={`p-1 transition-colors cursor-pointer ${
                            item.quantity >= maxStock
                              ? 'text-gray-300 cursor-not-allowed'
                              : 'text-gray-600 hover:text-black hover:bg-gray-100'
                          }`}
                          aria-label="Increase quantity"
                          title={item.quantity >= maxStock ? `You are out of stock — Max stock (${maxStock}) reached` : 'Increase quantity'}
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Price */}
                      <span className="text-xs font-bold text-gray-950 tabular-nums">
                        {formatPrice(item.product.discountedPrice * item.quantity)}
                      </span>
                    </div>
                    {item.quantity >= maxStock && (
                      <span className="text-[10px] text-red-600 font-semibold mt-1">
                        You are out of stock — Max stock ({maxStock}) reached
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* "You May Also Like" Product Carousel */}
          {!checkoutNotice && recommendations.length > 0 && (
            <div className="pt-4 border-t border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-900 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>You May Also Like</span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleScrollCarousel('left')}
                    className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-black transition cursor-pointer"
                    aria-label="Previous recommendation"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleScrollCarousel('right')}
                    className="p-1 rounded hover:bg-gray-100 text-gray-500 hover:text-black transition cursor-pointer"
                    aria-label="Next recommendation"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Horizontal Scroll Track */}
              <div
                ref={carouselRef}
                className="flex gap-3 overflow-x-auto no-scrollbar scroll-smooth pb-1"
              >
                {recommendations.map((rec) => {
                  const recImg =
                    rec.imageUrl ||
                    rec.image ||
                    (Array.isArray(rec.images) && rec.images[0]) ||
                    'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=200&q=80';
                  const recPrice = rec.discountedPrice || rec.price || 0;

                  return (
                    <div
                      key={rec.id}
                      className="w-36 shrink-0 bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex flex-col justify-between hover:border-gray-400 transition group"
                    >
                      <div>
                        <div className="w-full aspect-square rounded-lg overflow-hidden bg-white mb-2 border border-gray-100">
                          <img
                            src={recImg}
                            alt={rec.title || rec.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={(e) => {
                              e.target.src =
                                'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=200&q=80';
                            }}
                          />
                        </div>

                        <h5 className="text-[11px] font-bold text-gray-900 line-clamp-1">
                          {rec.title || rec.name}
                        </h5>
                        <p className="text-[10px] text-gray-500 font-bold mt-0.5 tabular-nums">
                          {formatPrice(recPrice)}
                        </p>
                      </div>

                      {(() => {
                        const recOutOfStock = (typeof rec.stockQuantity === 'number' && rec.stockQuantity <= 0) || rec.isSoldOut;
                        return (
                          <button
                            type="button"
                            disabled={recOutOfStock}
                            onClick={() => addToCart(rec, 1)}
                            className={`mt-2 w-full py-1 text-[10px] font-bold uppercase tracking-wider rounded transition-colors flex items-center justify-center gap-1 ${
                              recOutOfStock
                                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                                : 'bg-black hover:bg-red-600 text-white cursor-pointer'
                            }`}
                          >
                            {recOutOfStock ? (
                              <span>Out of Stock</span>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                <span>Add</span>
                              </>
                            )}
                          </button>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer / Checkout */}
        {cart.length > 0 && !checkoutNotice && (
          <div className="p-4 sm:p-5 border-t border-gray-200 bg-gray-50/70 space-y-3">
            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>Subtotal:</span>
              <span className="text-sm font-bold text-gray-900 tabular-nums">
                {formatPrice(total)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-600">
              <span>Delivery Charges:</span>
              <span className="font-semibold text-gray-900">
                {total >= FREE_DELIVERY_THRESHOLD ? (
                  <span className="text-emerald-700 font-bold uppercase">FREE</span>
                ) : (
                  formatPrice(STANDARD_DELIVERY_FEE)
                )}
              </span>
            </div>

            <button
              onClick={handleCheckout}
              className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCartOpen(false)}
              className="w-full py-2 bg-transparent hover:bg-gray-100 text-gray-700 rounded-md text-xs font-semibold transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
export default CartSidebar;
