import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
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
  ThumbsUp
} from 'lucide-react';
import { PRODUCTS } from '../data/dummyData.ts';
import { formatPrice, FREE_DELIVERY_THRESHOLD } from '../utils/formatters.ts';
import { useStore } from '../store/useStore.ts';
import { ProductCard } from '../components/ProductCard.jsx';

export const ProductDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, setCartOpen, products, fetchCatalog } = useStore();

  const [dbProduct, setDbProduct] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!products || products.length === 0) {
      fetchCatalog();
    }
  }, [fetchCatalog, products]);

  useEffect(() => {
    const found = products?.find((p) => String(p.id) === String(id) || p.slug === id);
    if (found) {
      setDbProduct(found);
    } else if (id) {
      setLoading(true);
      fetch(`/api/products/${id}`)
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
              images: Array.isArray(p.images) ? p.images : [firstImage],
              description: p.description || p.short_description || '',
              material: p.material || '',
              stockQuantity: Number(p.stock_quantity || 0),
              rating: Number(p.rating || 4.9),
              ratingCount: Number(p.reviews_count || 42),
              isSoldOut: Number(p.stock_quantity || 0) <= 0,
            });
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [id, products]);

  const product = dbProduct || products?.find((p) => String(p.id) === String(id) || p.slug === id) || PRODUCTS[0];

  const [selectedImage, setSelectedImage] = useState(product?.imageUrl || product?.image);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description'); // 'description' | 'specifications' | 'reviews'
  const [isAdded, setIsAdded] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [newReview, setNewReview] = useState({ name: '', rating: 5, comment: '' });
  const [reviewsList, setReviewsList] = useState([
    {
      id: 1,
      author: 'Fatima Z.',
      rating: 5,
      date: '2 days ago',
      verified: true,
      comment: 'Absolutely stunning quality! The packaging was extremely safe with multiple layers of bubble wrap. Not a single scratch or crack.',
      likes: 12
    },
    {
      id: 2,
      author: 'Hassan Tariq',
      rating: 5,
      date: '1 week ago',
      verified: true,
      comment: 'Matched the pictures exactly. Heavy-gauge material and very luxurious on our dining table. Will definitely order more crockery from SM Crockery.',
      likes: 8
    },
    {
      id: 3,
      author: 'Ayesha K.',
      rating: 4,
      date: '2 weeks ago',
      verified: true,
      comment: 'Very nice finish and fast delivery to Lahore within 3 days. Excellent customer service on WhatsApp.',
      likes: 5
    }
  ]);

  // Update selected image whenever product changes
  useEffect(() => {
    if (product) {
      setSelectedImage(product.imageUrl || product.image);
      setQuantity(1);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [product]);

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

  // Create a gallery of 4 clickable thumbnails (main image + complementary angles/details)
  const galleryImages = [
    product.imageUrl || product.image,
    "/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg",
    "/src/assets/images/crockery_wooden_tray_organizer_1793533081483.jpg",
    "/src/assets/images/crockery_stainless_cutlery_set_1793533081554.jpg",
  ].filter(Boolean);

  const handleAddToCart = () => {
    if (product.isSoldOut) return;
    addToCart(product, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1600);
  };

  const handleBuyNow = () => {
    if (product.isSoldOut) return;
    addToCart(product, quantity);
    setCartOpen(true);
  };

  const handleAddReview = (e) => {
    e.preventDefault();
    if (!newReview.name.trim() || !newReview.comment.trim()) return;
    setReviewsList([
      {
        id: Date.now(),
        author: newReview.name,
        rating: newReview.rating,
        date: 'Just now',
        verified: true,
        comment: newReview.comment,
        likes: 0
      },
      ...reviewsList
    ]);
    setNewReview({ name: '', rating: 5, comment: '' });
  };

  // Related products from same category or catalog
  const relatedProducts = PRODUCTS.filter((p) => p.id !== product.id).slice(0, 4);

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
            <span>SKU: {product.id.toUpperCase()}</span>
          </div>

          {/* Product Title in Large, Bold Font */}
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-gray-950 tracking-tight leading-tight">
            {product.title || product.name}
          </h1>

          {/* Star Rating & Sold Count Pill Badge */}
          <div className="flex items-center gap-3 text-xs">
            <div className="flex items-center gap-1">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.floor(product.rating || 5)
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-gray-200 text-gray-200'
                    }`}
                  />
                ))}
              </div>
              <span className="font-bold text-gray-900 ml-1">{product.rating || 4.9}</span>
              <span className="text-gray-500">({product.ratingCount || 42} reviews)</span>
            </div>

            <span className="text-gray-300">|</span>

            {/* Sold Count Badge (Soft green pill) */}
            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200">
              <TrendingUp className="w-3 h-3 text-emerald-600" />
              <span>{product.soldCount || 200}+ sold</span>
            </span>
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
            <span className={`w-2.5 h-2.5 rounded-full ${product.isSoldOut ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
            <span className="font-semibold text-gray-800">
              {product.isSoldOut ? 'Currently Out of Stock' : 'In Stock · Ready to dispatch from Karachi'}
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
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 hover:text-black font-bold transition-colors cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="w-10 text-center text-xs font-bold text-gray-900 tabular-nums">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 hover:text-black font-bold transition-colors cursor-pointer"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* Prominent Buttons Side-By-Side: "Add to Cart" and "Buy Now" */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Outlined / Secondary style: Add to Cart */}
              <button
                onClick={handleAddToCart}
                disabled={product.isSoldOut}
                className={`py-3 px-4 rounded-lg font-bold text-xs uppercase tracking-wider border-2 border-black flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  product.isSoldOut
                    ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                    : isAdded
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'text-black hover:bg-black hover:text-white active:scale-98 shadow-xs'
                }`}
              >
                {isAdded ? (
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
                onClick={handleBuyNow}
                disabled={product.isSoldOut}
                className={`py-3 px-4 rounded-lg font-bold text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-all shadow-md ${
                  product.isSoldOut
                    ? 'bg-gray-300 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 active:scale-98 cursor-pointer'
                }`}
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Buy Now</span>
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
          {/* Tab 1: Description */}
          {activeTab === 'description' && (
            <div className="space-y-4 text-xs sm:text-sm text-gray-700 leading-relaxed max-w-4xl">
              <h3 className="text-base font-bold text-gray-950">About This Crockery Collection</h3>
              <p>
                {product.description ||
                  "Crafted with exceptional precision and culinary flair, this tableware piece elevates your breakfast, lunch, and formal dinner presentations. Built with durable food-grade materials to withstand daily kitchen usage while retaining its vibrant finish."}
              </p>
              <p>
                Whether you are arranging a family feast, setting an intimate tea tray, or organizing pantry countertops, this product delivers seamless functionality, stain-resistance, and effortless cleanup.
              </p>

              <h4 className="text-sm font-bold text-gray-900 pt-2">Key Highlights:</h4>
              <ul className="list-disc pl-5 space-y-1.5 text-gray-600 text-xs">
                <li>100% Food-grade safe, lead-free and cadmium-free glaze.</li>
                <li>Heat resistant and chip-resistant reinforced rim architecture.</li>
                <li>Ergonomic handling tailored for comfortable tabletop serving.</li>
                <li>Delivered in custom-fitted protective air-cushion packaging.</li>
              </ul>
            </div>
          )}

          {/* Tab 2: Specifications */}
          {activeTab === 'specifications' && (
            <div className="max-w-2xl">
              <table className="w-full text-xs text-left border border-gray-200 rounded-lg overflow-hidden">
                <tbody className="divide-y divide-gray-200">
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2.5 font-bold text-gray-700 w-1/3">Brand</td>
                    <td className="px-4 py-2.5 text-gray-900">{product.brand || 'SM Crockery'}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-gray-700">Category</td>
                    <td className="px-4 py-2.5 text-gray-900">{product.category}</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2.5 font-bold text-gray-700">Material</td>
                    <td className="px-4 py-2.5 text-gray-900">Premium Ceramic Porcelain / Food-Grade Stainless / Acacia Wood</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-gray-700">Dishwasher Safe</td>
                    <td className="px-4 py-2.5 text-gray-900">Yes (Top rack recommended)</td>
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2.5 font-bold text-gray-700">Microwave Safe</td>
                    <td className="px-4 py-2.5 text-gray-900">Yes (Except metal accented items)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-bold text-gray-700">Origin</td>
                    <td className="px-4 py-2.5 text-gray-900">Imported & Packed in Karachi, Pakistan</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 3: Reviews */}
          {activeTab === 'reviews' && (
            <div className="space-y-8 max-w-4xl">
              {/* Reviews Summary */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-gray-50 rounded-xl border border-gray-200">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-gray-950">4.9</span>
                    <span className="text-xs text-gray-500">out of 5 stars</span>
                  </div>
                  <div className="flex text-amber-400 my-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-gray-500">Based on 42 verified customer reviews</p>
                </div>

                <div className="text-xs text-gray-600 space-y-1">
                  <div className="flex items-center gap-2">
                    <span>5 Stars</span>
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div className="bg-amber-400 h-2 rounded-full w-[92%]"></div>
                    </div>
                    <span>92%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>4 Stars</span>
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div className="bg-amber-400 h-2 rounded-full w-[8%]"></div>
                    </div>
                    <span>8%</span>
                  </div>
                </div>
              </div>

              {/* Review Submission Form */}
              <form onSubmit={handleAddReview} className="p-5 border border-gray-200 rounded-xl space-y-3 bg-white">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-900">Write a Customer Review</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-1">Your Name</label>
                    <input
                      type="text"
                      required
                      value={newReview.name}
                      onChange={(e) => setNewReview({ ...newReview, name: e.target.value })}
                      placeholder="e.g. Maryam Khan"
                      className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-600 mb-1">Rating</label>
                    <select
                      value={newReview.rating}
                      onChange={(e) => setNewReview({ ...newReview, rating: Number(e.target.value) })}
                      className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black"
                    >
                      <option value="5">★★★★★ (5 Stars - Outstanding)</option>
                      <option value="4">★★★★☆ (4 Stars - Very Good)</option>
                      <option value="3">★★★☆☆ (3 Stars - Average)</option>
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
                    className="w-full px-3 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 bg-black text-white text-xs font-bold rounded hover:bg-gray-800 transition-colors cursor-pointer"
                >
                  Submit Review
                </button>
              </form>

              {/* Reviews List */}
              <div className="space-y-4">
                {reviewsList.map((rev) => (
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
                ))}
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
    </div>
  );
};
export default ProductDetailsPage;
