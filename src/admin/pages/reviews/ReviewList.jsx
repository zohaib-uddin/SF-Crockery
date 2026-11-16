import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiStar,
  FiCheckCircle,
  FiXCircle,
  FiTrash2,
  FiRefreshCw,
  FiFilter,
  FiMessageSquare,
  FiChevronLeft,
  FiChevronRight,
  FiExternalLink,
  FiCheck,
  FiX,
  FiAlertCircle,
} from 'react-icons/fi';
import api from '../../utils/api.js';

export const ReviewList = () => {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');
  const [highlightedRowId, setHighlightedRowId] = useState(null);
  const handledHighlightRef = useRef(null);

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filter: 'all', 'pending', 'approved'
  const [statusFilter, setStatusFilter] = useState('all');

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);

  // Action states
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [expandedComments, setExpandedComments] = useState({});

  const fetchReviews = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', (highlightId ? 100 : limit).toString());

      if (statusFilter === 'pending') {
        params.append('is_approved', 'false');
      } else if (statusFilter === 'approved') {
        params.append('is_approved', 'true');
      }

      const res = await api.get(`/admin/reviews?${params.toString()}`);

      if (res.data?.success) {
        setReviews(res.data.data || []);
        setTotal(res.data.meta?.total || (res.data.data ? res.data.data.length : 0));
      } else {
        setReviews([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('Failed to load reviews:', err);
      toast.error('Unable to fetch product reviews from server.');
      setReviews([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [page, statusFilter, highlightId]);

  useEffect(() => {
    if (!highlightId || reviews.length === 0) return;
    if (handledHighlightRef.current === highlightId) return;
    const match = reviews.find((r) => String(r.id) === String(highlightId));
    if (match) {
      handledHighlightRef.current = highlightId;
      setHighlightedRowId(match.id);
      setExpandedComments((prev) => ({ ...prev, [match.id]: true }));
      setTimeout(() => {
        const el = document.getElementById(`review-row-${match.id}`) || document.getElementById(`review-card-${match.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      const timer = setTimeout(() => setHighlightedRowId(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [highlightId, reviews]);

  const handleApproveToggle = async (reviewId, currentApproval) => {
    const newApproval = !currentApproval;
    setUpdatingId(reviewId);

    try {
      const res = await api.put(`/admin/reviews/${reviewId}`, {
        is_approved: newApproval,
      });

      if (res.data?.success) {
        toast.success(
          newApproval
            ? 'Review approved! Product ratings recalculated.'
            : 'Review moved to pending moderation.'
        );
        setReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, isApproved: newApproval } : r))
        );
      } else {
        toast.error(res.data?.message || 'Failed to update review status.');
      }
    } catch (err) {
      console.error('Failed to approve review:', err);
      toast.error('Failed to update review approval status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/reviews/${reviewId}`);

      if (res.data?.success) {
        toast.success('Review removed and ratings recalculated.');
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        setTotal((prev) => Math.max(0, prev - 1));
        setDeletingId(null);
      } else {
        toast.error(res.data?.message || 'Failed to delete review.');
      }
    } catch (err) {
      console.error('Failed to delete review:', err);
      toast.error('Failed to delete review from database.');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleCommentExpand = (id) => {
    setExpandedComments((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    const count = Math.min(5, Math.max(1, Math.round(rating || 5)));
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <FiStar
          key={i}
          className={`w-4 h-4 ${
            i <= count
              ? 'text-amber-400 fill-amber-400'
              : 'text-slate-200 fill-transparent'
          }`}
        />
      );
    }
    return <div className="flex items-center gap-0.5">{stars}</div>;
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FiStar className="w-6 h-6 text-amber-500 fill-amber-500" />
            Product Reviews Moderation
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review customer feedback, approve verified testimonials, and moderate rating calculations.
          </p>
        </div>

        <button
          onClick={() => fetchReviews(true)}
          disabled={loading || isRefreshing}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors shadow-sm disabled:opacity-50 self-start sm:self-auto"
        >
          <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setStatusFilter('all');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Reviews
          </button>
          <button
            onClick={() => {
              setStatusFilter('pending');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              statusFilter === 'pending'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>Pending Moderation</span>
          </button>
          <button
            onClick={() => {
              setStatusFilter('approved');
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
              statusFilter === 'approved'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>Approved & Live</span>
          </button>
        </div>

        <span className="text-xs text-slate-500 px-3 font-medium">
          Total: <strong className="text-slate-800">{total}</strong> reviews
        </span>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3">
                <div className="h-5 bg-slate-200 rounded w-44"></div>
                <div className="h-5 bg-slate-200 rounded w-32"></div>
                <div className="h-5 bg-slate-200 rounded w-20"></div>
                <div className="h-5 bg-slate-200 rounded w-48"></div>
                <div className="h-5 bg-slate-200 rounded w-24"></div>
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 mx-auto mb-3 bg-amber-50 rounded-full flex items-center justify-center text-amber-500">
              <FiStar className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No reviews found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              There are currently no reviews matching the "{statusFilter}" moderation filter.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">
                      Product
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Customer
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Rating
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Feedback Comment
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviews.map((rev) => {
                    const isApproved = rev.isApproved || rev.is_approved;
                    const isUpdatingThis = updatingId === rev.id;
                    const isDeletingThis = deletingId === rev.id;
                    const isExpanded = expandedComments[rev.id];

                    const productTitle = rev.productName || `Product #${rev.productId}`;
                    const productImg =
                      rev.productImage ||
                      'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=200&q=80';

                    const isHighlighted = String(highlightedRowId) === String(rev.id);

                    return (
                      <tr
                        key={rev.id}
                        id={`review-row-${rev.id}`}
                        className={`hover:bg-slate-50/75 transition-all ${
                          isHighlighted ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-500' : ''
                        }`}
                      >
                        {/* Product Name with Thumbnail */}
                        <td className="px-6 py-4 max-w-xs">
                          <div className="flex items-center gap-3">
                            <img
                              src={productImg}
                              alt={productTitle}
                              className="w-10 h-10 object-cover rounded-lg border border-slate-200 bg-slate-100 flex-shrink-0"
                            />
                            <div className="truncate">
                              <Link
                                to={`/product/${rev.productSlug || rev.productId}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-slate-900 hover:text-blue-600 transition truncate block"
                                title={productTitle}
                              >
                                {productTitle}
                              </Link>
                              <span className="text-xs text-slate-400">
                                {formatDate(rev.createdAt || rev.created_at)}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-slate-800">
                            {rev.userName || 'Verified Buyer'}
                          </div>
                        </td>

                        {/* Rating Stars */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {renderStars(rev.rating)}
                            <span className="text-xs font-bold text-slate-700">
                              {rev.rating}/5
                            </span>
                          </div>
                        </td>

                        {/* Review Comment */}
                        <td className="px-6 py-4 max-w-md">
                          <div className="text-xs text-slate-700">
                            <p
                              className={`${
                                !isExpanded ? 'line-clamp-2' : ''
                              } cursor-pointer`}
                              onClick={() => toggleCommentExpand(rev.id)}
                            >
                              "{rev.comment}"
                            </p>
                            {rev.comment && rev.comment.length > 90 && (
                              <button
                                onClick={() => toggleCommentExpand(rev.id)}
                                className="text-[11px] text-blue-600 hover:underline font-medium mt-0.5"
                              >
                                {isExpanded ? 'Show less' : 'Read full'}
                              </button>
                            )}
                          </div>
                        </td>

                        {/* Status Badge */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {isApproved ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <FiCheckCircle className="w-3.5 h-3.5" />
                              Approved
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                              Pending
                            </span>
                          )}
                        </td>

                        {/* Action Buttons */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          {isDeletingThis ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 p-1 rounded-lg">
                              <span className="text-[11px] font-medium text-rose-700 px-1">
                                Delete?
                              </span>
                              <button
                                onClick={() => handleDeleteReview(rev.id)}
                                disabled={isDeleting}
                                className="p-1 text-white bg-rose-600 hover:bg-rose-700 rounded text-xs transition"
                              >
                                <FiCheck className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                disabled={isDeleting}
                                className="p-1 text-slate-600 hover:bg-slate-200 rounded text-xs transition"
                              >
                                <FiX className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              {/* Approve / Reject Toggle */}
                              <button
                                onClick={() => handleApproveToggle(rev.id, isApproved)}
                                disabled={isUpdatingThis}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                                  isApproved
                                    ? 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                                    : 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-sm'
                                }`}
                                title={isApproved ? 'Unapprove review' : 'Approve review'}
                              >
                                <FiCheckCircle className="w-3 h-3" />
                                <span>{isApproved ? 'Unapprove' : 'Approve'}</span>
                              </button>

                              {/* Delete Button */}
                              <button
                                onClick={() => setDeletingId(rev.id)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                                title="Delete review"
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

            {/* Mobile Responsive Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {reviews.map((rev) => {
                const isApproved = rev.isApproved || rev.is_approved;
                const productTitle = rev.productName || `Product #${rev.productId}`;

                const isHighlighted = String(highlightedRowId) === String(rev.id);

                return (
                  <div
                    key={rev.id}
                    id={`review-card-${rev.id}`}
                    className={`p-4 space-y-3 transition-all ${
                      isHighlighted ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-500' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-slate-900 text-sm truncate max-w-[200px]">
                        {productTitle}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          isApproved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isApproved ? 'Approved' : 'Pending'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>By: {rev.userName || 'Customer'}</span>
                      <div className="flex items-center gap-1">
                        {renderStars(rev.rating)}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      "{rev.comment}"
                    </p>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-[11px] text-slate-400">
                        {formatDate(rev.createdAt || rev.created_at)}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleApproveToggle(rev.id, isApproved)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-lg ${
                            isApproved
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {isApproved ? 'Unapprove' : 'Approve'}
                        </button>
                        <button
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
              <div>
                Showing <span className="font-semibold text-slate-900">{reviews.length > 0 ? (page - 1) * limit + 1 : 0}</span> to{' '}
                <span className="font-semibold text-slate-900">
                  {Math.min(page * limit, total)}
                </span>{' '}
                of <span className="font-semibold text-slate-900">{total}</span> reviews
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <FiChevronLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
                <span className="px-2 py-1 font-medium text-slate-800">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <span>Next</span>
                  <FiChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
