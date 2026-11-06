import React, { useState } from 'react';
import { X, Star, ShoppingCart, Check, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice } from '../utils/formatters.ts';

export const QuickViewModal: React.FC = () => {
  const { quickViewProduct, setQuickViewProduct, addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  if (!quickViewProduct) return null;

  const handleAddToCart = () => {
    if (quickViewProduct.isSoldOut) return;
    addToCart(quickViewProduct, quantity);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      setQuickViewProduct(null);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={() => setQuickViewProduct(null)}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in"
      />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        <button
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors z-20"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Product Image */}
          <div className="relative bg-gray-50 flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-gray-100">
            {quickViewProduct.isSoldOut && (
              <span className="absolute top-4 left-4 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider">
                SOLD OUT
              </span>
            )}
            <img
              src={quickViewProduct.imageUrl || quickViewProduct.image}
              alt={quickViewProduct.title}
              referrerPolicy="no-referrer"
              className="max-h-72 w-full object-contain"
            />
          </div>

          {/* Details */}
          <div className="p-6 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-600">
                {quickViewProduct.category}
              </span>
              <h2 className="text-base sm:text-lg font-bold text-gray-900 leading-snug">
                {quickViewProduct.title || quickViewProduct.name}
              </h2>

              {/* Rating */}
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < Math.floor(quickViewProduct.rating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-gray-200 text-gray-200'
                      }`}
                    />
                  ))}
                </div>
                <span>({quickViewProduct.ratingCount} reviews)</span>
                {quickViewProduct.soldCount > 0 && (
                  <span className="text-gray-400">· {quickViewProduct.soldCount}+ sold</span>
                )}
              </div>

              {/* Price */}
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-xl font-extrabold text-gray-950">
                  {formatPrice(quickViewProduct.discountedPrice)}
                </span>
                <span className="text-xs text-gray-400 line-through">
                  {formatPrice(quickViewProduct.originalPrice)}
                </span>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                  {quickViewProduct.discountPercent}% OFF
                </span>
              </div>

              {/* Description */}
              <p className="text-xs text-gray-600 leading-relaxed pt-2 border-t border-gray-100">
                {quickViewProduct.description}
              </p>

              {/* Highlights */}
              <div className="pt-2 grid grid-cols-2 gap-2 text-[11px] text-gray-600">
                <div className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-gray-500" />
                  <span>Free delivery over 5K</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-gray-500" />
                  <span>100% Original Crockery</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-gray-500" />
                  <span>7-Day Easy Return</span>
                </div>
              </div>
            </div>

            {/* Quantity and CTA */}
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-3">
              <div className="flex items-center border border-gray-300 rounded-md">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-l"
                >
                  -
                </button>
                <span className="px-3 text-xs font-bold tabular-nums text-gray-900">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-r"
                >
                  +
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={quickViewProduct.isSoldOut}
                className={`flex-1 py-2.5 px-4 rounded-md font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  quickViewProduct.isSoldOut
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    : added
                    ? 'bg-emerald-600 text-white'
                    : 'bg-black hover:bg-gray-800 text-white cursor-pointer active:scale-95'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Cart!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>{quickViewProduct.isSoldOut ? 'Sold Out' : 'Add to Cart'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
