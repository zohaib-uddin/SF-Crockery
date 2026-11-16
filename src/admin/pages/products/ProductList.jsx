import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiBox,
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiAlertTriangle,
  FiRefreshCw,
  FiFilter,
  FiChevronLeft,
  FiChevronRight,
  FiCheckCircle,
  FiXCircle,
  FiX,
  FiRotateCcw,
} from 'react-icons/fi';
import api from '../../utils/api.js';
import { useStore } from '../../../store/useStore.ts';
import { FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../../../utils/formatters.ts';

export const ProductList = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight') || '';

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const limit = 10;

  // Inline delete confirmation state (no window.alert/confirm)
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load Categories for dropdown filter
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await api.get('/categories');
        if (res.data?.success && Array.isArray(res.data.data)) {
          setCategories(res.data.data);
        }
      } catch (_) {}
    };
    loadCategories();
  }, []);

  // Fetch Products with filters
  const fetchProducts = async (page = 1, overrides = null) => {
    setIsRefreshing(true);
    try {
      const qSearch = overrides?.searchQuery !== undefined ? overrides.searchQuery : searchQuery;
      const qCat = overrides?.selectedCategory !== undefined ? overrides.selectedCategory : selectedCategory;

      const params = new URLSearchParams({
        page: String(page),
        limit: String(highlightId ? 100 : limit),
      });

      if (qSearch.trim()) {
        params.append('q', qSearch.trim());
      }

      if (qCat) {
        params.append('categoryId', qCat);
      }

      const response = await api.get(`/products?${params.toString()}`);

      if (response.data?.success && response.data?.data) {
        const data = response.data.data;
        const fetchedProducts = Array.isArray(data) ? data : data.products;
        const pages = data.totalPages || 1;
        const total = data.totalProducts ?? (Array.isArray(fetchedProducts) ? fetchedProducts.length : 0);
        const cur = data.currentPage || 1;
        setProducts(fetchedProducts || []);
        setTotalPages(pages || 1);
        setTotalProducts(total || 0);
        setCurrentPage(cur || 1);
      } else {
        setProducts([]);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to retrieve products.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchProducts(1);
  }, [selectedCategory, highlightId]);

  useEffect(() => {
    if (!highlightId || loading || products.length === 0) return;
    const el = document.querySelector(`[data-highlight-id="${highlightId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightId, loading, products]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchProducts(1);
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setCurrentPage(1);
    if (highlightId) setSearchParams({});
    fetchProducts(1, { searchQuery: '', selectedCategory: '' });
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
      fetchProducts(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDeleteProduct = async (id, name) => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/products/${id}`);
      if (res.data?.success) {
        toast.success(`Product "${name}" deleted.`);
        setProducts((prev) => prev.filter((p) => p.id !== id));
        setTotalProducts((prev) => Math.max(0, prev - 1));
        setDeletingId(null);
      } else {
        toast.error(res.data?.message || 'Failed to delete product.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete product.');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatPKR = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-2 text-xs text-slate-500 font-medium">
        <Link to="/admin/dashboard" className="hover:text-blue-600 transition-colors">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">Products</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            All Products
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage inventory, pricing, categories, and stock availability across all collections.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => fetchProducts(currentPage)}
            disabled={isRefreshing}
            className="p-2 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-colors disabled:opacity-50"
            title="Refresh product list"
          >
            <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
          </button>

          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-sm shadow-blue-600/30 transition-all hover:scale-[1.01]"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add New Product</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <FiSearch className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by product name, slug, or material..."
            className="w-full pl-10 pr-20 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          />
          <button
            type="submit"
            className="absolute inset-y-1 right-1 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
          >
            Search
          </button>
        </form>

        {/* Category Filter Dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="pl-3 pr-8 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 font-medium cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {(searchQuery || selectedCategory || highlightId) && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              title="Clear all product filters"
            >
              <FiRotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}

          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Total: <span className="font-bold text-slate-900">{totalProducts}</span>
          </span>
        </div>
      </div>

      {/* Product Content: Desktop Table / Mobile Stacked Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          /* Skeletons */
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between py-3.5 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-slate-200" />
                  <div className="space-y-1.5">
                    <div className="w-48 h-4 bg-slate-200 rounded" />
                    <div className="w-24 h-3 bg-slate-100 rounded" />
                  </div>
                </div>
                <div className="w-20 h-4 bg-slate-100 rounded" />
                <div className="w-20 h-4 bg-slate-200 rounded" />
                <div className="w-16 h-6 bg-slate-100 rounded-full" />
                <div className="w-24 h-8 bg-slate-100 rounded-lg" />
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
              <FiBox className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No Products Found</h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 mb-6">
              {searchQuery || selectedCategory
                ? 'No products matched your search or category filter. Try clearing filters.'
                : 'Get started by creating your first product in the inventory catalog.'}
            </p>
            <Link
              to="/admin/products/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors"
            >
              <FiPlus className="w-4 h-4" />
              <span>Add Your First Product</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop Table View (Hidden on mobile) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-6">Product</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4 text-center">Stock</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => {
                    const firstImage = Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null;
                    const isLowStock = product.stock_quantity < 10;
                    const isHighlighted = highlightId && String(product.id) === String(highlightId);

                    return (
                      <tr
                        key={product.id}
                        data-highlight-id={product.id}
                        className={`transition-colors group ${
                          isHighlighted
                            ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400'
                            : 'hover:bg-slate-50/60'
                        }`}
                      >
                        {/* Product Thumbnail & Name */}
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200/60 flex items-center justify-center overflow-hidden shrink-0">
                              {firstImage ? (
                                <img
                                  src={firstImage}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                              ) : (
                                <FiBox className="w-5 h-5 text-slate-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                                {product.name}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-mono text-[10px] text-slate-400">
                                  #{product.id}
                                </span>
                                {product.is_bestseller && (
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                                    Bestseller
                                  </span>
                                )}
                                {product.is_featured && (
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-blue-100 text-blue-800">
                                    Featured
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category Label */}
                        <td className="py-3.5 px-4 text-slate-600 font-medium">
                          {product.category_name || 'Unassigned'}
                        </td>

                        {/* Pricing & Delivery */}
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900">{formatPKR(product.price)}</p>
                          {product.compare_price && product.compare_price > product.price && (
                            <p className="text-[11px] text-slate-400 line-through">
                              {formatPKR(product.compare_price)}
                            </p>
                          )}
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Delivery:{' '}
                            <span className={Number(product.price) >= FREE_DELIVERY_THRESHOLD ? 'font-semibold text-emerald-700' : 'font-semibold text-slate-700'}>
                              {Number(product.price) >= FREE_DELIVERY_THRESHOLD ? 'FREE' : `+ ${formatPKR(STANDARD_DELIVERY_FEE)}`}
                            </span>
                          </p>
                        </td>

                        {/* Stock Quantity & Low Stock Warning */}
                        <td className="py-3.5 px-4 text-center">
                          {isLowStock ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                              <FiAlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                              <span>{product.stock_quantity <= 0 ? 'Out of Stock' : `${product.stock_quantity} Left`}</span>
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-700">
                              {product.stock_quantity}
                            </span>
                          )}
                        </td>

                        {/* Status Active / Inactive Badge */}
                        <td className="py-3.5 px-4 text-center">
                          {product.is_active !== false ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <FiCheckCircle className="w-3 h-3" />
                              <span>Active</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              <FiXCircle className="w-3 h-3" />
                              <span>Inactive</span>
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-6 text-right">
                          {deletingId === product.id ? (
                            /* Inline confirmation */
                            <div className="inline-flex items-center gap-1.5 p-1 bg-red-50 border border-red-200 rounded-xl">
                              <span className="text-[11px] font-semibold text-red-700 pl-1">
                                Delete?
                              </span>
                              <button
                                onClick={() => handleDeleteProduct(product.id, product.name)}
                                disabled={isDeleting}
                                className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold rounded-lg transition-colors disabled:opacity-50"
                              >
                                {isDeleting ? '...' : 'Yes'}
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                disabled={isDeleting}
                                className="p-1 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-200"
                              >
                                <FiX className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              {/* View on Storefront */}
                              <Link
                                to={`/product/${product.slug || product.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="View Product on Storefront"
                              >
                                <FiEye className="w-4 h-4" />
                              </Link>

                              {/* Edit Product */}
                              <button
                                onClick={() => navigate(`/admin/products/edit/${product.id}`)}
                                className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Edit Product"
                              >
                                <FiEdit2 className="w-4 h-4" />
                              </button>

                              {/* Delete Product */}
                              <button
                                onClick={() => setDeletingId(product.id)}
                                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete Product"
                              >
                                <FiTrash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Card Layout (Shown on small screens) */}
            <div className="md:hidden divide-y divide-slate-100">
              {products.map((product) => {
                const firstImage = Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : null;
                const isLowStock = product.stock_quantity < 10;
                const isHighlighted = highlightId && String(product.id) === String(highlightId);

                return (
                  <div
                    key={product.id}
                    data-highlight-id={product.id}
                    className={`p-4 space-y-3 ${
                      isHighlighted ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                        {firstImage ? (
                          <img
                            src={firstImage}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <FiBox className="w-6 h-6 text-slate-400 m-auto mt-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold text-slate-400">
                            #{product.id} &bull; {product.category_name || 'General'}
                          </span>
                          {product.is_active !== false ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                              Active
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                              Inactive
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mt-0.5 line-clamp-1">
                          {product.name}
                        </h4>
                        <div className="flex items-center justify-between mt-1">
                          <div>
                            <span className="font-bold text-slate-900 text-sm">
                              {formatPKR(product.price)}
                            </span>
                            <span className="block text-[10px] text-slate-500">
                              Delivery:{' '}
                              <span className={Number(product.price) >= FREE_DELIVERY_THRESHOLD ? 'font-semibold text-emerald-700' : 'font-semibold text-slate-700'}>
                                {Number(product.price) >= FREE_DELIVERY_THRESHOLD ? 'FREE' : `+ ${formatPKR(STANDARD_DELIVERY_FEE)}`}
                              </span>
                            </span>
                          </div>
                          {isLowStock ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600">
                              <FiAlertTriangle className="w-3 h-3" />
                              {product.stock_quantity <= 0 ? 'Out of Stock' : `${product.stock_quantity} Left`}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-medium">
                              Stock: {product.stock_quantity}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Mobile Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      {deletingId === product.id ? (
                        <div className="w-full flex items-center justify-between p-1 bg-red-50 border border-red-200 rounded-lg">
                          <span className="text-red-700 font-semibold text-xs pl-2">
                            Confirm permanent delete?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleDeleteProduct(product.id, product.name)}
                              className="px-2.5 py-1 bg-red-600 text-white rounded font-bold text-xs"
                            >
                              Yes
                            </button>
                            <button
                              onClick={() => setDeletingId(null)}
                              className="p-1 text-slate-500"
                            >
                              <FiX className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <Link
                            to={`/product/${product.slug || product.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-600 hover:text-blue-600 font-semibold"
                          >
                            <FiEye className="w-3.5 h-3.5" />
                            <span>Preview</span>
                          </Link>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => navigate(`/admin/products/edit/${product.id}`)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg font-semibold"
                            >
                              <FiEdit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              onClick={() => setDeletingId(product.id)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Component */}
            {totalPages > 1 && (
              <div className="p-4 sm:px-6 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                <span className="text-slate-500 font-medium">
                  Showing Page <span className="font-bold text-slate-800">{currentPage}</span> of{' '}
                  <span className="font-bold text-slate-800">{totalPages}</span>
                </span>

                <div className="inline-flex items-center gap-1">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <FiChevronLeft className="w-4 h-4" />
                  </button>

                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const pageNum = idx + 1;
                    // Show compact page numbers
                    if (
                      pageNum === 1 ||
                      pageNum === totalPages ||
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`w-8 h-8 rounded-lg font-semibold transition-colors ${
                            currentPage === pageNum
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                      return <span key={pageNum} className="px-1 text-slate-400">&hellip;</span>;
                    }
                    return null;
                  })}

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <FiChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProductList;
