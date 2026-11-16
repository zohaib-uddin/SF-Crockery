import React, { useState, useEffect } from 'react';
import { X, Star, ShoppingCart, Check, ShieldCheck, Truck, RefreshCw, Heart, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice, FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../utils/formatters.ts';

export const QuickViewModal: React.FC = () => {
  const { cart, quickViewProduct, setQuickViewProduct, addToCart, setCartOpen, toggleWishlist, isInWishlist, addToast } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [stockAlert, setStockAlert] = useState(false);
  const [selectedImg, setSelectedImg] = useState<string>('');

  const images = (
    quickViewProduct
      ? (Array.isArray(quickViewProduct.images) && quickViewProduct.images.length > 0
          ? quickViewProduct.images
          : [quickViewProduct.imageUrl || quickViewProduct.image])
      : []
  ).filter(Boolean);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedImg(quickViewProduct.imageUrl || quickViewProduct.image || (images[0] as string) || '');
      setQuantity(1);
      setStockAlert(false);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const currentImgIdx = Math.max(0, images.indexOf(selectedImg));

  const ratingCountVal = Number(quickViewProduct.ratingCount || (quickViewProduct as any).reviews_count || 0);
  const soldCountVal = Number(quickViewProduct.soldCount || (quickViewProduct as any).sold_count || 0);
  const currentRating = Number(quickViewProduct.rating || 0);
  const displayRating = ratingCountVal === 0 ? 4.5 : currentRating;
  const stockQty = typeof quickViewProduct.stockQuantity === 'number' ? quickViewProduct.stockQuantity : (quickViewProduct.isSoldOut ? 0 : 999);
  const isOutOfStock = stockQty <= 0 || quickViewProduct.isSoldOut;
  const inCartQty = (cart || []).find((item) => String(item.product.id) === String(quickViewProduct.id))?.quantity || 0;
  const remainingStock = Math.max(0, stockQty - inCartQty);
  const cannotAddMore = isOutOfStock || remainingStock <= 0;

  const handleAddToCart = () => {
    if (cannotAddMore) {
      setStockAlert(true);
      addToast('You are out of stock', 'error');
      return;
    }
    addToCart(quickViewProduct, Math.min(quantity, remainingStock));
    setAdded(true);
    setCartOpen(true);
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
      <div className="relative bg-white rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        <button
          onClick={() => setQuickViewProduct(null)}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors z-20 cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Product Image Area (Span 6) */}
          <div className="md:col-span-6 relative bg-gray-50 flex flex-col items-center justify-center p-6 border-b md:border-b-0 md:border-r border-gray-100">
            {isOutOfStock && (
              <span className="absolute top-4 left-4 z-10 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider shadow-sm">
                OUT OF STOCK
              </span>
            )}

            {/* Main Preview */}
            <div className="relative w-full aspect-square flex items-center justify-center overflow-hidden">
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const prevIdx = (currentImgIdx - 1 + images.length) % images.length;
                      setSelectedImg(images[prevIdx]);
                    }}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow-md transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const nextIdx = (currentImgIdx + 1) % images.length;
                      setSelectedImg(images[nextIdx]);
                    }}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow-md transition-all cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              <img
                src={selectedImg || quickViewProduct.imageUrl || quickViewProduct.image}
                alt={quickViewProduct.title}
                referrerPolicy="no-referrer"
                className="max-h-80 w-full object-contain"
              />
            </div>

            {/* Thumbnail Strip */}
            {images.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pt-3 max-w-full no-scrollbar">
                {images.map((imgSrc, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImg(imgSrc)}
                    className={`w-12 h-12 rounded-lg border-2 overflow-hidden shrink-0 transition-all cursor-pointer ${
                      selectedImg === imgSrc ? 'border-red-600 ring-2 ring-red-100' : 'border-gray-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={imgSrc} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details (Span 6) */}
          <div className="md:col-span-6 p-6 sm:p-7 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-red-600">
                {quickViewProduct.category}
              </span>
              <h2 className="text-base sm:text-lg font-bold text-gray-950 leading-snug">
                {quickViewProduct.title || quickViewProduct.name}
              </h2>

              {/* Rating & Sold count */}
              <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
                <div className="flex items-center text-amber-400">
                  {[...Array(5)].map((_, i) => {
                    const isFull = displayRating - i >= 0.75;
                    const isHalf = !isFull && displayRating - i >= 0.25;
                    if (isHalf) {
                      return (
                        <span key={i} className="relative inline-block w-3.5 h-3.5">
                          <Star className="w-3.5 h-3.5 fill-gray-200 text-gray-200" />
                          <span className="absolute inset-0 overflow-hidden w-1/2">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          </span>
                        </span>
                      );
                    }
                    return (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          isFull
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-gray-200 text-gray-200'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-medium text-gray-700">
                  {displayRating.toFixed(1)} ({ratingCountVal === 0 ? '0' : `${ratingCountVal} reviews`})
                </span>
                {soldCountVal >= 1 && (
                  <>
                    <span className="text-gray-300">·</span>
                    <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-1">
                      {soldCountVal} sold
                    </span>
                  </>
                )}
                {!isOutOfStock && stockQty <= 10 && (
                  <span className="text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.5 rounded text-[10px]">
                    Only {stockQty} left in stock
                  </span>
                )}
              </div>

              {/* Price */}
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-xl font-extrabold text-gray-950">
                  {formatPrice(quickViewProduct.discountedPrice)}
                </span>
                {quickViewProduct.originalPrice > quickViewProduct.discountedPrice && (
                  <span className="text-xs text-gray-400 line-through">
                    {formatPrice(quickViewProduct.originalPrice)}
                  </span>
                )}
                {quickViewProduct.discountPercent > 0 && (
                  <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded uppercase">
                    {quickViewProduct.discountPercent}% OFF
                  </span>
                )}
              </div>

              {/* Short Description */}
              <p className="text-xs text-gray-600 leading-relaxed pt-2 border-t border-gray-100 line-clamp-3">
                {(quickViewProduct as any).short_description || quickViewProduct.description || "Premium tableware crafted for everyday elegance."}
              </p>

              {/* Highlights */}
              <div className="pt-2 grid grid-cols-2 gap-2 text-[11px] text-gray-600">
                <div className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <span>{formatPrice(STANDARD_DELIVERY_FEE)} Delivery (Free over {formatPrice(FREE_DELIVERY_THRESHOLD)})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <span>100% Original Crockery</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <span>7-Day Easy Return</span>
                </div>
              </div>
            </div>

            {/* Quantity and CTA */}
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-3">
              <div className="flex items-center border border-gray-300 rounded-md">
                <button
                  type="button"
                  disabled={cannotAddMore || quantity <= 1}
                  onClick={() => {
                    setStockAlert(false);
                    setQuantity(Math.max(1, quantity - 1));
                  }}
                  className="px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-l cursor-pointer"
                >
                  -
                </button>
                <span className="px-3 text-xs font-bold tabular-nums text-gray-900">
                  {cannotAddMore ? 0 : Math.min(quantity, remainingStock)}
                </span>
                <button
                  type="button"
                  disabled={cannotAddMore}
                  onClick={() => {
                    if (quantity < remainingStock) {
                      setStockAlert(false);
                      setQuantity(quantity + 1);
                    } else {
                      setQuantity(remainingStock);
                      setStockAlert(true);
                      addToast('You are out of stock', 'error');
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-r cursor-pointer"
                  title={quantity >= remainingStock ? `Maximum stock (${stockQty}) reached` : 'Increase quantity'}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={cannotAddMore}
                className={`flex-1 py-2.5 px-4 rounded-md font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                  cannotAddMore
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed border border-gray-300'
                    : added
                    ? 'bg-emerald-600 text-white'
                    : 'bg-black hover:bg-gray-800 text-white cursor-pointer active:scale-95'
                }`}
              >
                {cannotAddMore ? (
                  <span>Product Out of Stock</span>
                ) : added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Cart!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(quickViewProduct)}
                aria-label={isInWishlist(quickViewProduct.id) ? "Remove from Wishlist" : "Add to Wishlist"}
                title={isInWishlist(quickViewProduct.id) ? "Saved to Wishlist" : "Add to Wishlist"}
                className={`p-2.5 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                  isInWishlist(quickViewProduct.id)
                    ? 'border-red-600 bg-red-50 text-red-600'
                    : 'border-gray-300 text-gray-700 hover:border-black hover:text-black bg-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${isInWishlist(quickViewProduct.id) ? 'fill-red-600' : ''}`} />
              </button>
            </div>
            {(cannotAddMore || stockAlert || quantity >= remainingStock) && (
              <p className="text-[11px] text-red-600 font-semibold mt-1.5">
                {isOutOfStock
                  ? 'You are out of stock.'
                  : remainingStock <= 0
                  ? `You are out of stock — Maximum stock (${stockQty}) already in cart.`
                  : `You are out of stock — Maximum available stock (${remainingStock}) reached.`}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
