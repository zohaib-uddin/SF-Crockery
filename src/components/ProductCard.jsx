import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Star, Video, Eye, Check, TrendingUp } from 'lucide-react';
import { formatPrice } from '../utils/formatters.ts';
import { useStore } from '../store/useStore.ts';

export const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart, setQuickViewProduct } = useStore();
  const [isAdded, setIsAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!product) return null;

  const handleCardClick = () => {
    navigate(`/product/${product.id}`);
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (product.isSoldOut) return;
    addToCart(product, 1);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1400);
  };

  const handleQuickView = (e) => {
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  const discountVal = product.discountPercent || product.discountPercentage || 0;

  return (
    <div
      onClick={handleCardClick}
      className="group relative bg-white border border-gray-200 hover:border-gray-300 rounded-lg overflow-hidden transition-all duration-200 hover:shadow-lg flex flex-col justify-between cursor-pointer"
    >
      {/* Product Image Area */}
      <div className="relative w-full aspect-square bg-[#F8F9FA] overflow-hidden flex items-center justify-center p-3 select-none">
        {/* Discount Badge (Top-Left) */}
        {discountVal > 0 && !product.isSoldOut && (
          <span className="absolute top-2 left-2 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider shadow-2xs">
            {discountVal}% OFF
          </span>
        )}

        {/* SOLD OUT Badge (Top-Right) */}
        {product.isSoldOut && (
          <span className="absolute top-2 right-2 z-10 bg-[#DC2626] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-sm uppercase tracking-wider shadow-2xs">
            SOLD OUT
          </span>
        )}

        {/* Video Badge (if applicable) */}
        {product.hasVideo && (
          <span className="absolute top-2 left-2 z-10 bg-black/85 text-white text-[10px] font-semibold px-2 py-0.5 rounded-sm flex items-center gap-1 shadow-2xs">
            <Video className="w-3 h-3 text-red-500" />
            <span>Video</span>
          </span>
        )}

        {/* Desktop Quick View Button floating on image */}
        <button
          onClick={handleQuickView}
          aria-label="Quick View"
          className="absolute top-2 right-2 hidden md:flex items-center justify-center w-7 h-7 bg-white/90 hover:bg-black hover:text-white text-gray-700 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 z-10"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>

        {/* Product Image */}
        {!imgError ? (
          <img
            src={product.imageUrl || product.image}
            alt={product.title || product.name}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300 rounded-sm"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 text-gray-400 p-4 text-center">
            <ShoppingCart className="w-8 h-8 text-gray-300 mb-1" />
            <span className="text-[11px] font-medium text-gray-500 line-clamp-2">
              {product.title || product.name}
            </span>
          </div>
        )}

        {/* Desktop Hover Effect: "Add to Cart" button overlaying the bottom of the image */}
        <div className="absolute inset-x-2 bottom-2 hidden md:block opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 transition-all duration-200 z-10">
          <button
            onClick={handleAddToCart}
            disabled={product.isSoldOut}
            className={`w-full py-2 px-3 rounded-md text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer ${
              product.isSoldOut
                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                : isAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-black hover:bg-gray-900 text-white active:scale-98'
            }`}
          >
            {isAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added to Cart!</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>{product.isSoldOut ? 'Sold Out' : 'Add to Cart'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Product Content Details */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between">
        <div>
          {/* Title: 2 lines with Tailwind line-clamp-2 */}
          <h3 className="text-xs sm:text-[13px] font-medium text-gray-800 line-clamp-2 leading-snug group-hover:text-red-600 transition-colors">
            {product.title || product.name}
          </h3>

          {/* Ratings & Sold Count Row */}
          {(product.ratingCount > 0 || product.soldCount > 0) && (
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-gray-500">
              {product.ratingCount > 0 && (
                <div className="flex items-center gap-0.5">
                  <div className="flex text-amber-400">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < Math.floor(product.rating || 5)
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-gray-200 text-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] text-gray-500 ml-0.5">({product.ratingCount})</span>
                </div>
              )}
              {product.soldCount > 0 && (
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-1">
                  <TrendingUp className="w-2.5 h-2.5" />
                  <span>{product.soldCount}+ sold</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Pricing Row */}
        <div className="mt-3 pt-2.5 border-t border-gray-100">
          <div className="flex items-baseline justify-between gap-1">
            <div className="flex items-baseline gap-2 flex-wrap">
              {/* Discounted / Current Price */}
              <span className="text-sm sm:text-base lg:text-lg font-bold text-gray-900 tracking-tight">
                {formatPrice(product.discountedPrice)}
              </span>

              {/* Strikethrough Original Price */}
              {product.originalPrice > product.discountedPrice && (
                <span className="text-xs text-gray-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
            </div>

            {/* Icon button for quick desktop cart add (complementing image overlay) */}
            <button
              onClick={handleAddToCart}
              disabled={product.isSoldOut}
              className={`hidden md:flex lg:hidden w-7 h-7 rounded-full items-center justify-center border border-gray-300 text-gray-700 hover:bg-black hover:text-white transition-colors ${
                product.isSoldOut ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
              }`}
              title="Add to Cart"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Always-Visible "Add to Cart" Button (Per strict prompt requirement) */}
          <div className="mt-2.5 md:hidden">
            <button
              onClick={handleAddToCart}
              disabled={product.isSoldOut}
              className={`w-full py-1.5 px-3 rounded-md text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                product.isSoldOut
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : isAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-black text-white hover:bg-gray-800'
              }`}
            >
              {isAdded ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-3 h-3" />
                  <span>{product.isSoldOut ? 'Sold Out' : 'Add to Cart'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProductCard;
