import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Star, Video, Eye, Check, TrendingUp, Heart } from 'lucide-react';
import { formatPrice } from '../utils/formatters.ts';
import { useStore } from '../store/useStore.ts';

export const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { cart, addToCart, setCartOpen, setQuickViewProduct, toggleWishlist, isInWishlist, addToast } = useStore();
  const [isAdded, setIsAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!product) return null;

  const stockQty = typeof product.stockQuantity === 'number' ? product.stockQuantity : (product.isSoldOut ? 0 : 999);
  const isOutOfStock = stockQty <= 0 || product.isSoldOut;
  const inCartQty = (cart || []).find((item) => String(item.product.id) === String(product.id))?.quantity || 0;
  const remainingStock = Math.max(0, stockQty - inCartQty);
  const cannotAdd = isOutOfStock || remainingStock <= 0;

  const handleCardClick = () => {
    navigate(`/product/${product.slug || product.id}`);
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (cannotAdd) {
      addToast('You are out of stock', 'error');
      return;
    }
    addToCart(product, 1);
    setIsAdded(true);
    setCartOpen(true);
    setTimeout(() => setIsAdded(false), 1400);
  };

  const handleQuickView = (e) => {
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  const discountVal = product.discountPercent || product.discountPercentage || 0;
  const ratingCountVal = Number(product.ratingCount || product.reviews_count || 0);
  const soldCountVal = Number(product.soldCount || product.sold_count || 0);
  const currentRating = Number(product.rating || 0);
  const displayRating = ratingCountVal === 0 ? 4.5 : currentRating;

  return (
    <div
      onClick={handleCardClick}
      className="group relative bg-white border border-gray-200/90 hover:border-gray-300 rounded-xl overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between cursor-pointer"
    >
      {/* Product Image Area */}
      <div className="relative w-full aspect-[10/11] bg-[#F8F9FA] overflow-hidden flex items-center justify-center p-2.5 sm:p-3 select-none">
        {/* Discount Badge (Top-Left) */}
        {discountVal > 0 && !isOutOfStock && (
          <span className="absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider shadow-2xs">
            {discountVal}% OFF
          </span>
        )}

        {/* OUT OF STOCK Badge (Top-Right) */}
        {isOutOfStock && (
          <span className="absolute top-2 right-2 z-10 bg-[#DC2626] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-sm uppercase tracking-wider shadow-2xs">
            OUT OF STOCK
          </span>
        )}

        {/* Video Badge (if applicable) */}
        {product.hasVideo && (
          <span className="absolute top-2 left-2 z-10 bg-black/85 text-white text-[10px] font-semibold px-2 py-0.5 rounded-sm flex items-center gap-1 shadow-2xs">
            <Video className="w-3 h-3 text-red-500" />
            <span>Video</span>
          </span>
        )}

        {/* Desktop Quick View & Wishlist Buttons floating on image */}
        <div className="absolute top-2 right-2 flex items-center gap-1.5 z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(product);
            }}
            aria-label="Wishlist"
            title={isInWishlist(product.id) ? "Saved to Wishlist" : "Save to Wishlist"}
            className={`flex items-center justify-center w-7 h-7 rounded-full shadow-md transition-all duration-200 cursor-pointer ${
              isInWishlist(product.id)
                ? 'bg-red-50 text-red-600 opacity-100 ring-1 ring-red-300'
                : 'bg-white/90 hover:bg-black hover:text-white text-gray-700 opacity-0 group-hover:opacity-100'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isInWishlist(product.id) ? 'fill-red-600' : ''}`} />
          </button>
          <button
            onClick={handleQuickView}
            aria-label="Quick View"
            title="Quick View"
            className="hidden md:flex items-center justify-center w-7 h-7 bg-white/90 hover:bg-black hover:text-white text-gray-700 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Product Image */}
        {!imgError ? (
          <img
            src={product.imageUrl || product.image}
            alt={product.title || product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out rounded-md"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 text-gray-400 p-4 text-center">
            <ShoppingCart className="w-8 h-8 text-gray-300 mb-1" />
            <span className="text-[11px] font-medium text-gray-500 line-clamp-2">
              {product.title || product.name}
            </span>
          </div>
        )}
      </div>

      {/* Product Content Details */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between">
        <div>
          {/* Title: 2 lines with Tailwind line-clamp-2 */}
          <h3 className="text-xs sm:text-[13px] font-medium text-gray-800 line-clamp-2 leading-snug group-hover:text-red-600 transition-colors">
            {product.title || product.name}
          </h3>

          {/* Ratings & Sold Count Row */}
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-gray-500 flex-wrap">
            <div className="flex items-center gap-0.5">
              <div className="flex items-center text-amber-400">
                {[...Array(5)].map((_, i) => {
                  const isFull = displayRating - i >= 0.75;
                  const isHalf = !isFull && displayRating - i >= 0.25;
                  if (isHalf) {
                    return (
                      <span key={i} className="relative inline-block w-3 h-3">
                        <Star className="w-3 h-3 fill-gray-200 text-gray-200" />
                        <span className="absolute inset-0 overflow-hidden w-1/2">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        </span>
                      </span>
                    );
                  }
                  return (
                    <Star
                      key={i}
                      className={`w-3 h-3 ${
                        isFull
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-gray-200 text-gray-200'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[10px] font-medium text-gray-600 ml-0.5">
                {displayRating.toFixed(1)} ({ratingCountVal})
              </span>
            </div>
            {soldCountVal >= 1 && (
              <>
                <span className="text-gray-300">·</span>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-1">
                  <TrendingUp className="w-2.5 h-2.5" />
                  <span>{soldCountVal} sold</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Pricing Row with Inline Add to Cart Button */}
        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-1.5">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            {/* Discounted / Current Price */}
            <span className="text-sm sm:text-base font-bold text-gray-950 tracking-tight">
              {formatPrice(product.discountedPrice)}
            </span>

            {/* Strikethrough Original Price */}
            {product.originalPrice > product.discountedPrice && (
              <span className="text-[11px] sm:text-xs text-gray-400 line-through">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          {/* Inline Add to Cart Button on bottom-right */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={cannotAdd}
            className={`shrink-0 px-2.5 py-1.5 sm:px-3 rounded-md text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-2xs ${
              cannotAdd
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                : isAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-black text-white hover:bg-red-600 active:scale-95 cursor-pointer'
            }`}
            title={cannotAdd ? 'You are out of stock' : 'Add to Cart'}
          >
            {cannotAdd ? (
              <span className="text-[10px] text-red-600 font-semibold">Out of Stock</span>
            ) : isAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Added</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Add</span>
              </>
            )}
          </button>
        </div>
        {!isOutOfStock && remainingStock <= 0 && (
          <p className="mt-1 text-[10px] font-semibold text-red-600">
            You are out of stock (max {stockQty} in cart)
          </p>
        )}
      </div>
    </div>
  );
};
export default ProductCard;
