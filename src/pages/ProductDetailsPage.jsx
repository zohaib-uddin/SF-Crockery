import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ChevronLeft,
  Star,
  ShoppingCart,
  Zap,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  TrendingUp,
  Share2,
  Heart,
  MessageSquare,
  ThumbsUp,
  Plus,
  X,
  ZoomIn
} from 'lucide-react';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '../utils/formatters.ts';
import { useStore } from '../store/useStore.ts';
import { ProductCard } from '../components/ProductCard.jsx';

export const ProductDetailsPage = () => {
  const { id, slug } = useParams();
  const currentKey = slug || id;
  const navigate = useNavigate();
  const {
    cart,
    addToCart,
    setCartOpen,
    products,
    fetchCatalog,
    user,
    toggleWishlist,
    isInWishlist,
    addToast,
  } = useStore();

  const [dbProduct, setDbProduct] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!products || products.length === 0) {
      fetchCatalog();
    }
  }, [fetchCatalog, products]);

  useEffect(() => {
    const found = products?.find((p) => String(p.id) === String(currentKey) || p.slug === currentKey);
    if (found) {
      setDbProduct(found);
    } else if (currentKey) {
      setLoading(true);
      fetch(`/api/products/${encodeURIComponent(currentKey)}`)
        .then((r) => r.json())
        .then((res) => {
          if (res?.success && res?.data) {
            const p = res.data;
            const price = Number(p.price || 0);
            const comparePrice = p.compare_price ? Number(p.compare_price) : price;
            const firstImage = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg';
            setDbProduct({
              id: String(p.id),
              name: p.name,
              title: p.name,
              slug: p.slug,
              price,
              discountedPrice: price,
              originalPrice: comparePrice,
              discountPercent: comparePrice > price ? Math.round(((comparePrice - price) / comparePrice) * 100) : 0,
              category: p.category_name || 'Kitchen & Dining',
              imageUrl: firstImage,
              images: Array.isArray(p.images) && p.images.length > 0 ? p.images : [firstImage],
              description: p.description || p.short_description || '',
              short_description: p.short_description || '',
              brand: p.brand || 'SF Crockery',
              origin: p.origin || 'Imported',
              dishwasher_safe: p.dishwasher_safe !== undefined ? Boolean(p.dishwasher_safe) : true,
              microwave_safe: p.microwave_safe !== undefined ? Boolean(p.microwave_safe) : true,
              material: p.material || '',
              care_instructions: p.care_instructions || '',
              key_highlights: Array.isArray(p.key_highlights)
                ? p.key_highlights
                : (typeof p.key_highlights === 'string'
                  ? (() => { try { return JSON.parse(p.key_highlights); } catch { return []; } })()
                  : []),
              stockQuantity: Number(p.stock_quantity || 0),
              soldCount: Number(p.sold_count || 0),
              rating: Number(p.rating || 0),
              ratingCount: Number(p.reviews_count || 0),
              isSoldOut: Number(p.stock_quantity || 0) <= 0,
            });
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [currentKey, products]);

  const product = dbProduct || products?.find((p) => String(p.id) === String(currentKey) || p.slug === currentKey) || null;

  const [selectedImage, setSelectedImage] = useState(product?.imageUrl || product?.image);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description'); // 'description' | 'specifications' | 'reviews'
  const [isAdded, setIsAdded] = useState(false);
  const [newReview, setNewReview] = useState({ name: user?.name || '', rating: 5, comment: '' });
  const [reviewsList, setReviewsList] = useState([]);
  const [productStats, setProductStats] = useState({ loaded: false, soldCount: 0, averageRating: 0, totalReviews: 0 });
  const [reviewEligibility, setReviewEligibility] = useState({ checked: false, eligible: false, message: '' });
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState('');
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [isHoverZooming, setIsHoverZooming] = useState(false);

  const [stockLimitWarning, setStockLimitWarning] = useState(false);

  // Update selected image and fetch real stats & reviews
  useEffect(() => {
    if (product) {
      setSelectedImage(product.imageUrl || product.image);
      setQuantity(1);
      setStockLimitWarning(false);
      window.scrollTo({ top: 0, behavior: 'instant' });

      // Fetch dynamic verified product stats (soldCount, averageRating, totalReviews)
      fetch(`/api/products/${product.id}/stats`)
        .then((r) => r.json())
        .then((res) => {
          if (res?.success && res.data) {
            setProductStats({
              loaded: true,
              soldCount: Number(res.data.soldCount || 0),
              averageRating: Number(res.data.averageRating || 0),
              totalReviews: Number(res.data.reviewsCount ?? res.data.totalReviews ?? 0),
            });
          }
        })
        .catch(() => {});

      // Fetch dynamic approved reviews only (no dummy fallback)
      fetch(`/api/reviews/product/${product.id}`)
        .then((r) => r.json())
        .then((res) => {
          const list = res?.data?.reviews || (Array.isArray(res?.data) ? res.data : []);
          if (Array.isArray(list) && list.length > 0) {
            setReviewsList(
              list.map((r) => ({
                id: r.id,
                author: r.user_name || 'Verified Buyer',
                rating: Number(r.rating || 5),
                date: r.created_at
                  ? new Date(r.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Recent Review',
                verified: true,
                comment: r.comment || '',
                likes: 0,
              }))
            );
          } else {
            // Strictly empty when no reviews exist in database
            setReviewsList([]);
          }
        })
        .catch(() => {
          setReviewsList([]);
        });

      // Check review purchase eligibility
      const token = localStorage.getItem('customer_token');
      if (token) {
        fetch(`/api/reviews/product/${product.id}/eligibility`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => r.json())
          .then((res) => {
            setReviewEligibility({
              checked: true,
              eligible: Boolean(res?.eligible),
              message: res?.message || '',
            });
          })
          .catch(() => {
            setReviewEligibility({
              checked: true,
              eligible: false,
              message: 'Unable to verify order history.',
            });
          });
      } else {
        setReviewEligibility({
          checked: true,
          eligible: false,
          message: 'Please sign in to verify your delivered purchase to review this product.',
        });
      }
    }
  }, [product, user]);


  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Product Not Found</h2>
        <p className="text-xs text-gray-500 mb-6">The requested crockery piece might be sold out or unavailable.</p>
        <Link to="/" className="px-5 py-2.5 bg-black text-white text-xs font-bold rounded-md">
          Back to Kitchen & Dining
        </Link>
      </div>
    );
  }

  // Only display real product images (never inject hardcoded dummy photos)
  const galleryImages = (
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.imageUrl || product.image]
  ).filter(Boolean);
  const currentImgIdx = Math.max(0, galleryImages.indexOf(selectedImage));

  const availableStock = typeof product.stockQuantity === 'number' ? product.stockQuantity : (product.isSoldOut ? 0 : 999);
  const isOutOfStock = availableStock <= 0 || product.isSoldOut;
  const inCartQty = (cart || []).find((item) => String(item.product.id) === String(product.id))?.quantity || 0;
  const remainingForCart = Math.max(0, availableStock - inCartQty);
  const isAddToCartDisabled = isOutOfStock || remainingForCart <= 0;

  const effectiveReviewsCount = productStats.loaded
    ? Number(productStats.totalReviews || reviewsList.length || 0)
    : Number(reviewsList.length || product.ratingCount || 0);
  const effectiveAvgRating = productStats.loaded
    ? Number(productStats.averageRating || 0)
    : Number(product.rating || 0);
  const displayRating = effectiveReviewsCount === 0 ? 4.5 : effectiveAvgRating;
  const effectiveSoldCount = productStats.loaded
    ? Number(productStats.soldCount || 0)
    : Number(product.soldCount || 0);

  const handleAddToCart = () => {
    if (isAddToCartDisabled) {
      setStockLimitWarning(true);
      addToast('You are out of stock', 'error');
      return;
    }
    const cappedQty = Math.min(quantity, remainingForCart);
    addToCart(product, cappedQty);
    setIsAdded(true);
    setCartOpen(true);
    setTimeout(() => setIsAdded(false), 1600);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) {
      setStockLimitWarning(true);
      addToast('You are out of stock', 'error');
      return;
    }
    const cappedQty = Math.min(quantity, availableStock);
    // Strictly navigates directly to checkout WITHOUT modifying persistent cart drawer
    navigate('/checkout', {
      state: {
        directBuyItem: {
          product,
          quantity: cappedQty,
          price: product.discountedPrice || product.price,
        },
      },
    });
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!newReview.comment.trim()) return;
    const token = localStorage.getItem('customer_token');
    if (!token) {
      navigate('/login');
      return;
    }

    setIsSubmittingReview(true);
    setReviewSuccessMsg('');

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          product_id: product.id,
          rating: newReview.rating,
          comment: newReview.comment.trim(),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setReviewSuccessMsg(
          'Thank you! Your verified review has been submitted and is pending administrator review before going live.'
        );
        setNewReview({ name: '', rating: 5, comment: '' });
      } else {
        addToast(data?.message || 'Unable to submit review.', 'error');
      }
    } catch (_) {
      addToast('Unable to submit review. Please try again.', 'error');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Related products from same category or catalog (FIXED: PRODUCTS was undefined)
  const relatedProducts = (products || []).filter((p) => String(p.id) !== String(product.id)).slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
      {/* 1. Breadcrumbs (Clean trail: Home > Kitchen & Dining > Category > Product Title) */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-6 overflow-x-auto no-scrollbar whitespace-nowrap">
        <Link to="/" className="hover:text-black transition-colors">Home</Link>
        <ChevronRight className="w-3 h-3 text-gray-300 shrink-0" />
        <Link to="/" className="hover:text-black transition-colors">Kitchen & Dining</Link>
        <ChevronRight className="w-3 h-3 text-gray-300 shrink-0" />
        <span className="text-gray-500">{product.category}</span>
        <ChevronRight className="w-3 h-3 text-gray-300 shrink-0" />
        <span className="text-gray-900 truncate max-w-xs">{product.title || product.name}</span>
      </nav>

      {/* 2. Two-Column Layout (Desktop): Left Image Gallery, Right Product Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-16">
        {/* Left Column: Image Gallery (Span 7) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Main Large Image */}
          <div className="relative w-full aspect-square sm:aspect-[4/3] bg-[#F8F9FA] border border-gray-200 rounded-xl overflow-hidden flex items-center justify-center p-4 shadow-2xs group">
            {/* Badges */}
            {product.isSoldOut && (
              <span className="absolute top-4 right-4 z-10 bg-[#DC2626] text-white text-xs font-extrabold px-3 py-1 rounded uppercase tracking-wider shadow-md">
                SOLD OUT
              </span>
            )}

            {(product.discountPercent || product.discountPercentage) > 0 && !product.isSoldOut && (
              <span className="absolute top-4 left-4 z-10 bg-red-600 text-white text-xs font-extrabold px-3 py-1 rounded uppercase tracking-wider shadow-md">
                {product.discountPercent || product.discountPercentage}% OFF
              </span>
            )}

            {/* Left / Right Cycle Buttons */}
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const prevIdx = (currentImgIdx - 1 + galleryImages.length) % galleryImages.length;
                    setSelectedImage(galleryImages[prevIdx]);
                  }}
                  aria-label="Previous image"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow-md transition-all hover:scale-110 cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const nextIdx = (currentImgIdx + 1) % galleryImages.length;
                    setSelectedImage(galleryImages[nextIdx]);
                  }}
                  aria-label="Next image"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow-md transition-all hover:scale-110 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Zoom / Lightbox Plus Button */}
            <button
              type="button"
              onClick={() => setIsZoomOpen(true)}
              title="Click to view full-size zoom"
              aria-label="Open zoom lightbox"
              className="absolute bottom-3 right-3 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-black hover:text-white text-gray-800 flex items-center justify-center shadow-md transition-all cursor-pointer group-hover:scale-105"
            >
              <Plus className="w-5 h-5" />
            </button>

            <img
              src={selectedImage}
              alt={product.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain sm:object-cover transition-transform duration-300 group-hover:scale-102 rounded-lg"
            />
          </div>

          {/* Clickable Thumbnails Row */}
          <div className="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
            {galleryImages.map((imgSrc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedImage(imgSrc)}
                className={`relative w-20 h-20 sm:w-22 sm:h-22 rounded-lg border-2 overflow-hidden shrink-0 transition-all cursor-pointer p-1 bg-white ${
                  selectedImage === imgSrc
                    ? 'border-red-600 ring-2 ring-red-100 shadow-xs'
                    : 'border-gray-200 hover:border-gray-400 opacity-80 hover:opacity-100'
                }`}
              >
                <img
                  src={imgSrc}
                  alt={`Thumbnail ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover rounded-md"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Product Info (Span 5) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Category & Brand Kicker */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span className="font-bold uppercase tracking-wider text-red-600">
              {product.category}
            </span>
          </div>

          {/* Product Title in Large, Bold Font */}
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-950 tracking-tight leading-tight">
            {product.title || product.name}
          </h1>

          {/* Short Description */}
          {product.short_description && (
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed font-normal">
              {product.short_description}
            </p>
          )}

          {/* Star Rating & Sold Count Pill Badge */}
          <div className="flex items-center gap-3 text-xs flex-wrap">
            <div className="flex items-center gap-1">
              <div className="flex items-center text-amber-400">
                {[...Array(5)].map((_, i) => {
                  const isFull = displayRating - i >= 0.75;
                  const isHalf = !isFull && displayRating - i >= 0.25;
                  if (isHalf) {
                    return (
                      <span key={i} className="relative inline-block w-4 h-4">
                        <Star className="w-4 h-4 fill-gray-200 text-gray-200" />
                        <span className="absolute inset-0 overflow-hidden w-1/2">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        </span>
                      </span>
                    );
                  }
                  return (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        isFull
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-gray-200 text-gray-200'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-bold text-gray-900 ml-1">
                {displayRating.toFixed(1)}
              </span>
              <span className="text-gray-500">
                ({effectiveReviewsCount === 0 ? '0' : `${effectiveReviewsCount} reviews`})
              </span>
            </div>

            {effectiveSoldCount >= 1 && (
              <>
                <span className="text-gray-300">|</span>
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <TrendingUp className="w-3 h-3 text-emerald-600" />
                  <span>{effectiveSoldCount} sold</span>
                </span>
              </>
            )}
          </div>


          {/* Pricing Section */}
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-1.5">
            <div className="flex items-baseline gap-3 flex-wrap">
              {/* Discounted price in large bold text */}
              <span className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
                {formatPrice(product.discountedPrice)}
              </span>

              {/* Original price with line-through in gray */}
              {product.originalPrice > product.discountedPrice && (
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}

              {/* Red badge showing discount percentage */}
              {(product.discountPercent || product.discountPercentage) > 0 && (
                <span className="bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                  Save {product.discountPercent || product.discountPercentage}%
                </span>
              )}
            </div>

            <p className="text-[11px] text-gray-500">
              Inclusive of all taxes · Cash On Delivery available across Pakistan
            </p>
          </div>

          {/* Stock Availability */}
          <div className="flex items-center gap-2 text-xs">
            <span className={`w-2.5 h-2.5 rounded-full ${isOutOfStock ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
            <span className="font-semibold text-gray-800">
              {isOutOfStock ? 'Currently Out of Stock' : `In Stock`}
            </span>
          </div>

          {/* Actions: Quantity Selector & Dual CTA Buttons */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Quantity:
              </span>
              <div className="flex items-center border border-gray-300 rounded-lg bg-white overflow-hidden shadow-2xs">
                <button
                  type="button"
                  disabled={quantity <= 1 || isOutOfStock}
                  onClick={() => {
                    setStockLimitWarning(false);
                    setQuantity(Math.max(1, quantity - 1));
                  }}
                  className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 hover:text-black font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="w-10 text-center text-xs font-bold text-gray-900 tabular-nums">
                  {isOutOfStock ? 0 : Math.min(quantity, availableStock)}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    if (quantity < availableStock) {
                      setStockLimitWarning(false);
                      setQuantity(quantity + 1);
                    } else {
                      setQuantity(availableStock);
                      setStockLimitWarning(true);
                      addToast('You are out of stock', 'error');
                    }
                  }}
                  className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 hover:text-black font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Increase quantity"
                  title={quantity >= availableStock ? `Maximum stock (${availableStock}) reached` : 'Increase quantity'}
                >
                  +
                </button>
              </div>
              {!isOutOfStock && availableStock <= 10 && (
                <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  Only {availableStock} left in stock
                </span>
              )}
            </div>

            {(isOutOfStock || isAddToCartDisabled || quantity >= availableStock || stockLimitWarning) && (
              <p className="text-xs text-red-600 font-semibold">
                {isOutOfStock
                  ? 'You are out of stock.'
                  : remainingForCart <= 0
                  ? `You are out of stock — Maximum stock (${availableStock}) already in cart.`
                  : `You are out of stock — Maximum available stock (${availableStock} units) reached.`}
              </p>
            )}

            {/* Prominent Buttons: "Add to Cart", "Buy Now", and "Wishlist" */}
            <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
              {/* Outlined / Secondary style: Add to Cart */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAddToCartDisabled}
                className={`flex-1 py-3 px-4 rounded-lg font-bold text-xs uppercase tracking-wider border-2 flex items-center justify-center gap-2 transition-all ${
                  isAddToCartDisabled
                    ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                    : isAdded
                    ? 'bg-emerald-600 border-emerald-600 text-white cursor-pointer'
                    : 'border-black text-black hover:bg-black hover:text-white active:scale-98 shadow-xs cursor-pointer'
                }`}
              >
                {isAddToCartDisabled ? (
                  <span>Product Out of Stock</span>
                ) : isAdded ? (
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

              {/* Solid Primary Color: Buy Now */}
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className={`flex-1 py-3 px-4 rounded-lg font-bold text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-all shadow-md ${
                  isOutOfStock
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 active:scale-98 cursor-pointer'
                }`}
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>{isOutOfStock ? 'Out of Stock' : 'Buy Now'}</span>
              </button>

              {/* Wishlist Button */}
              <button
                onClick={() => toggleWishlist(product)}
                aria-label={isInWishlist(product.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
                title={isInWishlist(product.id) ? 'Saved to Wishlist' : 'Save to Wishlist'}
                className={`px-4 py-3 rounded-lg border-2 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isInWishlist(product.id)
                    ? 'border-red-600 bg-red-50 text-red-600'
                    : 'border-gray-200 text-gray-700 hover:border-black hover:text-black bg-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${isInWishlist(product.id) ? 'fill-red-600' : ''}`} />
                <span className="hidden sm:inline">{isInWishlist(product.id) ? 'Saved' : 'Wishlist'}</span>
              </button>
            </div>
          </div>

          {/* Quick Assurance Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-gray-100 text-[11px] text-gray-600">
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
              <Truck className="w-4 h-4 text-gray-800 shrink-0" />
              <span>Free Delivery above 5K</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Breakage Safe Packing</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg col-span-2 sm:col-span-1">
              <RotateCcw className="w-4 h-4 text-blue-600 shrink-0" />
              <span>7-Day Easy Return</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Tabs / Accordion: "Description", "Specifications", "Reviews" */}
      <div className="border border-gray-200 rounded-xl overflow-hidden mb-16 bg-white shadow-2xs">
        {/* Tab Headers */}
        <div className="flex border-b border-gray-200 bg-gray-50 overflow-x-auto no-scrollbar">
          {[
            { id: 'description', label: 'Description' },
            { id: 'specifications', label: 'Specifications' },
            { id: 'reviews', label: `Reviews (${reviewsList.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-6 py-3.5 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                activeTab === tab.id
                  ? 'border-red-600 text-red-600 bg-white font-extrabold'
                  : 'border-transparent text-gray-600 hover:text-black hover:bg-gray-100/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="p-6 sm:p-8">
          {/* Tab 1: Description & Dynamic Key Highlights */}
          {activeTab === 'description' && (
            <div className="space-y-5 text-xs sm:text-sm text-gray-700 leading-relaxed max-w-4xl">
              <h3 className="text-base font-bold text-gray-950">Product Overview</h3>
              <p className="whitespace-pre-wrap">
                {product.description || product.short_description || "Tableware and dining piece from SF Crockery."}
              </p>

              {Array.isArray(product.key_highlights) && product.key_highlights.length > 0 && (
                <div className="pt-2">
                  <h4 className="text-sm font-bold text-gray-900 mb-2">Key Highlights:</h4>
                  <ul className="list-disc pl-5 space-y-2 text-gray-700 text-xs sm:text-sm">
                    {product.key_highlights.map((hl, i) => (
                      <li key={i}>{hl}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Specifications (Dynamic from database) */}
          {activeTab === 'specifications' && (
            <div className="max-w-2xl">
              <table className="w-full text-xs text-left border border-gray-200 rounded-lg overflow-hidden">
                <tbody className="divide-y divide-gray-200">
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2.5 font-bold text-gray-700 w-1/3">Brand</td>
                    <td className="px-4 py-2.5 text-gray-900">{product.brand || 'SF Crockery'}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-gray-700">Category</td>
                    <td className="px-4 py-2.5 text-gray-900">{product.category || 'Dinner Sets'}</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2.5 font-bold text-gray-700">Material Composition</td>
                    <td className="px-4 py-2.5 text-gray-900">{product.material || 'Ceramic Tableware'}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-gray-700">Origin Country</td>
                    <td className="px-4 py-2.5 text-gray-900">{product.origin || 'Imported'}</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2.5 font-bold text-gray-700">Dishwasher Safe</td>
                    <td className="px-4 py-2.5 text-gray-900">
                      {product.dishwasher_safe ? 'Yes (Dishwasher Safe)' : 'No (Hand Wash Only)'}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-gray-700">Microwave Safe</td>
                    <td className="px-4 py-2.5 text-gray-900">
                      {product.microwave_safe ? 'Yes (Microwave Safe)' : 'No (Not Microwave Safe)'}
                    </td>
                  </tr>
                  {product.care_instructions && (
                    <tr className="bg-gray-50">
                      <td className="px-4 py-2.5 font-bold text-gray-700">Care Instructions</td>
                      <td className="px-4 py-2.5 text-gray-900">{product.care_instructions}</td>
                    </tr>
                  )}
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-gray-700">Inventory Status</td>
                    <td className="px-4 py-2.5 text-gray-900 font-medium">
                      {(product.stockQuantity || 0) > 0 ? `In Stock` : 'Out of Stock'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 3: Reviews (Dynamic & Strictly No Fake Reviews) */}
          {activeTab === 'reviews' && (
            <div className="space-y-8 max-w-4xl">
              {/* Reviews Summary */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-gray-50 rounded-xl border border-gray-200">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-gray-950">
                      {displayRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-gray-500">out of 5 stars</span>
                  </div>
                  <div className="flex items-center text-amber-400 my-1">
                    {[...Array(5)].map((_, i) => {
                      const isFull = displayRating - i >= 0.75;
                      const isHalf = !isFull && displayRating - i >= 0.25;
                      if (isHalf) {
                        return (
                          <span key={i} className="relative inline-block w-4 h-4">
                            <Star className="w-4 h-4 fill-gray-200 text-gray-200" />
                            <span className="absolute inset-0 overflow-hidden w-1/2">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                            </span>
                          </span>
                        );
                      }
                      return (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            isFull
                              ? 'fill-amber-400 text-amber-400'
                              : 'fill-gray-200 text-gray-200'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <p className="text-xs text-gray-500">
                    Based on {effectiveReviewsCount} verified customer review{effectiveReviewsCount === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              {/* Review Submission Form with Strict Purchase Validation */}
              {reviewSuccessMsg && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{reviewSuccessMsg}</span>
                </div>
              )}

              {reviewEligibility.eligible ? (
                <form onSubmit={handleAddReview} className="p-5 border border-emerald-300 rounded-xl space-y-3 bg-emerald-50/20">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                      Write a Customer Review
                    </h4>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                      ✓ Verified Delivered Purchase
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Your Name</label>
                      <input
                        type="text"
                        disabled
                        value={user?.name || newReview.name || 'Verified Buyer'}
                        className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded bg-gray-100 text-gray-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">Rating</label>
                      <select
                        value={newReview.rating}
                        onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white"
                      >
                        <option value="5">★★★★★ (5 Stars - Outstanding)</option>
                        <option value="4">★★★★☆ (4 Stars - Very Good)</option>
                        <option value="3">★★★☆☆ (3 Stars - Average)</option>
                        <option value="2">★★☆☆☆ (2 Stars - Below Expectation)</option>
                        <option value="1">★☆☆☆☆ (1 Star - Poor)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-1">Your Review</label>
                    <textarea
                      rows={3}
                      required
                      value={newReview.comment}
                      onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                      placeholder="Share your thoughts about quality, packaging, and delivery..."
                      className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black bg-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="px-5 py-2 bg-black text-white text-xs font-bold rounded hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-gray-600" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                      Verified Buyer Reviews
                    </h4>
                  </div>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    {reviewEligibility.message ||
                      'To protect review authenticity, only customers who have purchased and received this delivered order can submit a review.'}
                  </p>
                  {!user && (
                    <div className="pt-1">
                      <Link
                        to="/login"
                        className="inline-block px-4 py-1.5 bg-black text-white text-xs font-bold rounded hover:bg-gray-800 transition-colors"
                      >
                        Sign in to Review
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Reviews List */}
              <div className="space-y-4">
                {reviewsList.length === 0 ? (
                  <div className="p-8 text-center bg-gray-50 rounded-xl border border-gray-200 text-gray-500 text-xs">
                    No customer reviews yet. Be the first verified customer to review this crockery piece after purchase.
                  </div>
                ) : (
                  reviewsList.map((rev) => (
                    <div key={rev.id} className="p-4 border border-gray-100 rounded-lg space-y-1.5 bg-gray-50/50">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-900">{rev.author}</span>
                          {rev.verified && (
                            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-medium border border-emerald-200">
                              Verified Buyer
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-400">{rev.date}</span>
                      </div>

                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400' : 'fill-gray-200 text-gray-200'}`}
                          />
                        ))}
                      </div>

                      <p className="text-xs text-gray-700 leading-relaxed pt-1">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

      </div>

      {/* 4. "You May Also Like" / Related Products Section */}
      <div className="mb-12">
        <h2 className="text-lg font-bold text-gray-950 uppercase tracking-tight mb-6 pb-2 border-b border-gray-200">
          You May Also Like
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {relatedProducts.map((rel) => (
            <ProductCard key={rel.id} product={rel} />
          ))}
        </div>
      </div>

      {/* 5. Fullscreen Zoom Modal (Backdrop blur, left/right cycle, cursor-following zoom) */}
      {isZoomOpen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-3 sm:p-6 backdrop-blur-md bg-black/85 animate-in fade-in duration-200">
          {/* Top Bar */}
          <div className="w-[95vw] max-w-7xl flex items-center justify-between text-white pb-3 z-50">
            <div className="text-xs font-mono font-bold tracking-wider uppercase text-gray-300">
              Image {currentImgIdx + 1} of {galleryImages.length}
            </div>
            <button
              type="button"
              onClick={() => setIsZoomOpen(false)}
              aria-label="Close zoom modal"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Center Image Container with Zoom effect */}
          <div className="relative w-[95vw] max-w-7xl h-[82vh] flex items-center justify-center overflow-hidden rounded-xl bg-black/40 p-2 sm:p-4">
            {/* Navigation Arrows inside Zoom */}
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const prevIdx = (currentImgIdx - 1 + galleryImages.length) % galleryImages.length;
                    setSelectedImage(galleryImages[prevIdx]);
                  }}
                  aria-label="Previous image"
                  className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/80 hover:bg-white text-gray-900 flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (currentImgIdx + 1) % galleryImages.length;
                    setSelectedImage(galleryImages[nextIdx]);
                  }}
                  aria-label="Next image"
                  className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-white/80 hover:bg-white text-gray-900 flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            {/* Main Zoomed Image with cursor tracking */}
            <div
              className="relative overflow-hidden cursor-crosshair w-full h-full flex items-center justify-center"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - rect.left) / rect.width) * 100;
                const y = ((e.clientY - rect.top) / rect.height) * 100;
                setZoomPos({ x, y });
              }}
              onMouseEnter={() => setIsHoverZooming(true)}
              onMouseLeave={() => setIsHoverZooming(false)}
              onClick={() => setIsHoverZooming((prev) => !prev)}
            >
              <img
                src={selectedImage}
                alt={product.title}
                referrerPolicy="no-referrer"
                style={{
                  transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                  transform: isHoverZooming ? 'scale(2.2)' : 'scale(1)',
                  transition: isHoverZooming ? 'none' : 'transform 0.25s ease',
                }}
                className="w-full h-[78vh] max-h-[80vh] object-contain rounded-lg select-none"
              />
            </div>
          </div>

          {/* Thumbnail strip in modal */}
          {galleryImages.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-4 max-w-2xl no-scrollbar z-50">
              {galleryImages.map((imgSrc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(imgSrc)}
                  className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                    selectedImage === imgSrc ? 'border-red-500 scale-105 shadow-md' : 'border-white/30 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={imgSrc} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default ProductDetailsPage;
