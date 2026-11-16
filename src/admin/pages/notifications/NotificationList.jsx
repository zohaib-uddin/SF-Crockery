import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import {
  FiBell,
  FiPlus,
  FiTrash2,
  FiRefreshCw,
  FiEye,
  FiGlobe,
  FiUser,
  FiCheck,
  FiX,
  FiSend,
  FiVolume2,
  FiAlertCircle,
  FiExternalLink,
  FiMessageSquare,
  FiStar,
  FiTag,
} from 'react-icons/fi';
import api from '../../utils/api.js';

export const NotificationList = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [counts, setCounts] = useState({ total: 0, unread: 0, read: 0 });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unread' | 'read'
  const [expandedId, setExpandedId] = useState(null);

  // Inline delete confirmation state
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchNotifications = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);

    try {
      // Connect to backend notifications admin endpoint with filter parameter
      const res = await api.get(`/admin/notifications/all?filter=${filterMode}`);
      if (res.data?.success) {
        setNotifications(res.data.data || []);
        if (res.data.counts) setCounts(res.data.counts);
      } else {
        const res2 = await api.get('/notifications');
        setNotifications(res2.data?.data || []);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
      try {
        const res2 = await api.get('/notifications');
        setNotifications(res2.data?.data || []);
      } catch {
        toast.error('Unable to fetch notifications from server.');
        setNotifications([]);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const handleSync = () => fetchNotifications(false);
    window.addEventListener('admin-notifications-updated', handleSync);
    // Live polling every 8 seconds for real-time customer registrations and orders
    const interval = setInterval(() => {
      fetchNotifications(false);
    }, 8000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('admin-notifications-updated', handleSync);
    };
  }, [filterMode]);

  const handleToggleRead = async (id, currentRead) => {
    try {
      const res = await api.put(`/notifications/${id}/toggle`, { is_read: !currentRead });
      if (res.data?.success) {
        toast.success(!currentRead ? 'Marked as read.' : 'Marked as unread.');
        fetchNotifications(false);
        window.dispatchEvent(new CustomEvent('admin-notifications-updated'));
      }
    } catch (_) {
      try {
        await api.put(`/notifications/${id}/read`);
        toast.success('Marked as read.');
        fetchNotifications(false);
        window.dispatchEvent(new CustomEvent('admin-notifications-updated'));
      } catch {
        toast.error('Failed to update notification.');
      }
    }
  };

  const handleOpenNotificationTarget = async (item) => {
    if (!item.is_read) {
      try {
        await api.put(`/notifications/${item.id}/toggle`, { is_read: true });
        window.dispatchEvent(new CustomEvent('admin-notifications-updated'));
      } catch (_) {}
    }
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleDeleteNotification = async (id) => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/notifications/${id}`);
      if (res.data?.success) {
        toast.success('Notification deleted.');
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        setDeletingId(null);
        fetchNotifications(false);
        window.dispatchEvent(new CustomEvent('admin-notifications-updated'));
      } else {
        toast.error(res.data?.message || 'Failed to delete notification.');
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
      try {
        const res2 = await api.delete(`/notifications/${id}`);
        if (res2.data?.success) {
          toast.success('Notification deleted.');
          setNotifications((prev) => prev.filter((n) => n.id !== id));
          setDeletingId(null);
          fetchNotifications(false);
          window.dispatchEvent(new CustomEvent('admin-notifications-updated'));
        } else {
          toast.error('Failed to delete notification.');
        }
      } catch {
        toast.error('Failed to delete notification.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDateDisplay = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const parsed = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
      return format(parsed, 'MMM dd, yyyy • hh:mm a');
    } catch {
      return dateString;
    }
  };

  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FiBell className="w-6 h-6 text-slate-700" />
            Broadcasts & Push Notifications
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Send real-time alerts, seasonal announcements, and order notifications to customers.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            onClick={() => fetchNotifications(true)}
            disabled={loading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            title="Refresh notifications"
          >
            <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <Link
            to="/admin/notifications/broadcast"
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition shadow-sm"
          >
            <FiPlus className="w-4 h-4" />
            <span>Send Broadcast</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs (All vs Unread vs Read — permanent storage) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setFilterMode('all')}
          className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            filterMode === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All Notifications ({counts.total || 0})
        </button>
        <button
          onClick={() => setFilterMode('unread')}
          className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            filterMode === 'unread'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Unread ({counts.unread || 0})
        </button>
        <button
          onClick={() => setFilterMode('read')}
          className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
            filterMode === 'read'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Read ({counts.read ?? Math.max(0, (counts.total || 0) - (counts.unread || 0))})
        </button>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3">
                <div className="h-6 bg-slate-200 rounded w-48"></div>
                <div className="h-6 bg-slate-200 rounded w-24"></div>
                <div className="h-6 bg-slate-200 rounded w-28"></div>
                <div className="h-6 bg-slate-200 rounded w-36"></div>
                <div className="h-6 bg-slate-200 rounded w-16"></div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
              <FiBell className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No notifications found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              {filterMode === 'unread'
                ? 'All notifications have been marked as read.'
                : filterMode === 'read'
                ? 'No read notifications yet.'
                : 'Broadcast nationwide sales, new inventory arrivals, or delivery alerts.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">
                      Title
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Type
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Date Sent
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
                  {notifications.map((item) => {
                    const isDeletingThis = deletingId === item.id;
                    const isExpanded = expandedId === item.id;
                    const isGlobal = !item.user_id;
                    const isRead = Boolean(item.is_read);

                    return (
                      <React.Fragment key={item.id}>
                        <tr
                          className="hover:bg-slate-50/75 transition-colors cursor-pointer"
                          onClick={() => toggleExpand(item.id)}
                        >
                          {/* Title */}
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <span className="truncate max-w-md">{item.title}</span>
                            </div>
                            <div className="text-xs text-slate-400 font-normal line-clamp-1 mt-0.5">
                              {item.message}
                            </div>
                          </td>

                          {/* Type */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            {item.type === 'user_registration' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200">
                                <FiUser className="w-3 h-3" />
                                New Customer
                              </span>
                            ) : item.type === 'order_placement' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <FiSend className="w-3 h-3" />
                                Order Placed
                              </span>
                            ) : item.type === 'low_stock' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                <FiAlertCircle className="w-3 h-3" />
                                Low Stock
                              </span>
                            ) : item.type === 'out_of_stock' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                                <FiAlertCircle className="w-3 h-3" />
                                Out of Stock
                              </span>
                            ) : item.type === 'coupon_expiring' || item.type === 'coupon_expired' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 text-orange-700 border border-orange-200">
                                <FiTag className="w-3 h-3" />
                                {item.type === 'coupon_expired' ? 'Coupon Expired' : 'Coupon Expiring'}
                              </span>
                            ) : item.type === 'contact_message' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                                <FiMessageSquare className="w-3 h-3" />
                                Contact Message
                              </span>
                            ) : item.type === 'review_created' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700 border border-yellow-200">
                                <FiStar className="w-3 h-3" />
                                Product Review
                              </span>
                            ) : isGlobal ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200">
                                <FiGlobe className="w-3 h-3" />
                                Global Broadcast
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                <FiUser className="w-3 h-3" />
                                User-Specific
                              </span>
                            )}
                          </td>

                          {/* Date Sent */}
                          <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                            {formatDateDisplay(item.created_at)}
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            {isRead ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <FiCheck className="w-3 h-3" />
                                Read
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                                Unread
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td
                            className="px-6 py-4 whitespace-nowrap text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isDeletingThis ? (
                              <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 p-1 rounded-lg">
                                <span className="text-[11px] font-medium text-rose-700 px-1">
                                  Delete?
                                </span>
                                <button
                                  onClick={() => handleDeleteNotification(item.id)}
                                  disabled={isDeleting}
                                  className="p-1 text-white bg-rose-600 hover:bg-rose-700 rounded text-xs transition cursor-pointer"
                                  title="Confirm delete"
                                >
                                  <FiCheck className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setDeletingId(null)}
                                  disabled={isDeleting}
                                  className="p-1 text-slate-600 hover:bg-slate-200 rounded text-xs transition cursor-pointer"
                                  title="Cancel"
                                >
                                  <FiX className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-2">
                                {item.link && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenNotificationTarget(item)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                                    title="Open Related Page"
                                  >
                                    <FiExternalLink className="w-3 h-3" />
                                    <span>Open</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => handleToggleRead(item.id, isRead)}
                                  className={`px-2 py-1 text-xs font-semibold rounded-md border transition cursor-pointer ${
                                    isRead
                                      ? 'text-slate-600 border-slate-300 hover:bg-slate-100'
                                      : 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100'
                                  }`}
                                  title={isRead ? 'Mark as Unread' : 'Mark as Read'}
                                >
                                  {isRead ? 'Mark Unread' : 'Mark Read'}
                                </button>
                                <button
                                  onClick={() => toggleExpand(item.id)}
                                  className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                  title="View Details"
                                >
                                  <FiEye className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setDeletingId(item.id)}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                                  title="Delete Notification"
                                >
                                  <FiTrash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>

                        {/* Expanded details row */}
                        {isExpanded && (
                          <tr className="bg-slate-50/90 border-b border-slate-200">
                            <td colSpan={5} className="px-8 py-4">
                              <div className="space-y-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                    Full Message Content
                                  </div>
                                  {item.link && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenNotificationTarget(item)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition cursor-pointer"
                                    >
                                      <span>Open Record</span>
                                      <FiExternalLink className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                                  {item.message}
                                </p>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {notifications.map((item) => {
                const isRead = Boolean(item.is_read);
                return (
                  <div key={item.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 text-sm">{item.title}</span>
                      <span className="text-[10px] uppercase font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded shrink-0">
                        {item.type || 'Broadcast'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2">{item.message}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
                      <span>{formatDateDisplay(item.created_at)}</span>
                      <div className="flex items-center gap-2">
                        {item.link && (
                          <button
                            type="button"
                            onClick={() => handleOpenNotificationTarget(item)}
                            className="text-blue-600 font-semibold hover:underline text-xs"
                          >
                            Open
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleRead(item.id, isRead)}
                          className="text-slate-600 font-medium hover:underline text-xs"
                        >
                          {isRead ? 'Mark Unread' : 'Mark Read'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNotification(item.id)}
                          className="text-rose-600 font-medium hover:underline text-xs"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
