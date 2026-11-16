import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiMail,
  FiInbox,
  FiSearch,
  FiCheckCircle,
  FiTrash2,
  FiRefreshCw,
  FiPhone,
  FiCalendar,
  FiExternalLink,
  FiChevronDown,
  FiChevronUp,
  FiSend,
  FiEye,
  FiCheck,
  FiX,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi';
import api from '../../utils/api.js';

export const MessageList = () => {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');
  const [highlightedRowId, setHighlightedRowId] = useState(null);
  const handledHighlightRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState('all'); // 'all', 'unread', 'replied'

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);

  // Row expand state (for full message reading)
  const [expandedRowId, setExpandedRowId] = useState(null);

  // Action states
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reply Modal State
  const [replyModalMsg, setReplyModalMsg] = useState(null);
  const [replySubject, setReplySubject] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);

  const fetchMessages = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', (highlightId ? 100 : limit).toString());

      if (search.trim()) params.append('search', search.trim());
      if (statusTab === 'unread') params.append('is_read', 'false');
      if (statusTab === 'replied') params.append('replied', 'true');

      const res = await api.get(`/admin/messages?${params.toString()}`);

      if (res.data?.success) {
        setMessages(res.data.data || []);
        setTotal(res.data.meta?.total || (res.data.data ? res.data.data.length : 0));
      } else {
        setMessages([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
      toast.error('Unable to fetch contact messages from server.');
      setMessages([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [page, statusTab, highlightId]);

  useEffect(() => {
    if (!highlightId || messages.length === 0) return;
    if (handledHighlightRef.current === highlightId) return;
    const match = messages.find((m) => String(m.id) === String(highlightId));
    if (match) {
      handledHighlightRef.current = highlightId;
      setExpandedRowId(match.id);
      setHighlightedRowId(match.id);
      if (!match.is_read) {
        handleToggleRead(match.id, false);
      }
      setTimeout(() => {
        const el = document.getElementById(`message-row-${match.id}`) || document.getElementById(`message-card-${match.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      const timer = setTimeout(() => setHighlightedRowId(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [highlightId, messages]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchMessages();
  };

  const handleToggleRead = async (messageId, currentIsRead) => {
    const newIsRead = !currentIsRead;
    setUpdatingId(messageId);

    try {
      const res = await api.put(`/admin/messages/${messageId}`, {
        is_read: newIsRead,
      });

      if (res.data?.success) {
        toast.success(newIsRead ? 'Marked as read' : 'Marked as unread');
        setMessages((prev) =>
          prev.map((m) => (m.id === messageId ? { ...m, is_read: newIsRead } : m))
        );
      } else {
        toast.error('Failed to update message status.');
      }
    } catch (err) {
      console.error('Failed to update read state:', err);
      toast.error('Failed to update message.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleReplied = async (messageId, currentReplied) => {
    const newReplied = !currentReplied;
    setUpdatingId(messageId);

    try {
      const res = await api.put(`/admin/messages/${messageId}`, {
        replied: newReplied,
        is_read: true, // replying also marks it as read
      });

      if (res.data?.success) {
        toast.success(newReplied ? 'Marked as replied' : 'Unmarked replied');
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, replied: newReplied, is_read: true } : m
          )
        );
      } else {
        toast.error('Failed to update reply status.');
      }
    } catch (err) {
      console.error('Failed to update reply state:', err);
      toast.error('Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/messages/${messageId}`);

      if (res.data?.success) {
        toast.success('Message deleted successfully.');
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
        setTotal((prev) => Math.max(0, prev - 1));
        setDeletingId(null);
      } else {
        toast.error(res.data?.message || 'Failed to delete message.');
      }
    } catch (err) {
      console.error('Failed to delete message:', err);
      toast.error('Failed to delete message.');
    } finally {
      setIsDeleting(false);
    }
  };

  const openReplyModal = (msg) => {
    setReplyModalMsg(msg);
    setReplySubject(msg.subject ? `Re: ${msg.subject}` : 'Re: Your Inquiry with SM Crockery');
    setReplyBody(`Dear ${msg.name},\n\nThank you for contacting SM Crockery.\n\nBest regards,\nSM Crockery Customer Support`);
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyModalMsg) return;
    if (!replyBody.trim()) {
      toast.error('Please enter a reply message.');
      return;
    }

    setIsSendingReply(true);
    try {
      const res = await api.post(`/admin/messages/${replyModalMsg.id}/reply`, {
        replyMessage: replyBody.trim(),
        subject: replySubject.trim(),
      });

      if (res.data?.success) {
        toast.success(`Reply email sent to ${replyModalMsg.email}`);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === replyModalMsg.id ? { ...m, replied: true, is_read: true } : m
          )
        );
        setReplyModalMsg(null);
        setReplyBody('');
      } else {
        toast.error(res.data?.message || 'Failed to send reply email.');
      }
    } catch (err) {
      console.error('Failed to send reply email:', err);
      toast.error(err.response?.data?.message || 'Failed to send reply email.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const toggleRowExpand = (id, currentRead) => {
    if (expandedRowId === id) {
      setExpandedRowId(null);
    } else {
      setExpandedRowId(id);
      // Automatically mark as read when user clicks to open details
      if (!currentRead) {
        handleToggleRead(id, false);
      }
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FiInbox className="w-6 h-6 text-slate-700" />
            Contact Inquiries & Support Messages
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Read messages submitted via the customer contact form, manage response statuses, and reply via email.
          </p>
        </div>

        <button
          onClick={() => fetchMessages(true)}
          disabled={loading || isRefreshing}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors shadow-sm disabled:opacity-50 self-start sm:self-auto"
        >
          <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tabs and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start">
            <button
              onClick={() => {
                setStatusTab('all');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                statusTab === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Inquiries
            </button>
            <button
              onClick={() => {
                setStatusTab('unread');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
                statusTab === 'unread'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              Unread
            </button>
            <button
              onClick={() => {
                setStatusTab('replied');
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
                statusTab === 'replied'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Replied
            </button>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-80">
            <div className="relative w-full">
              <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, subject..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Messages Inbox Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3">
                <div className="h-5 bg-slate-200 rounded w-36"></div>
                <div className="h-5 bg-slate-200 rounded w-48"></div>
                <div className="h-5 bg-slate-200 rounded w-48"></div>
                <div className="h-5 bg-slate-200 rounded w-20"></div>
                <div className="h-5 bg-slate-200 rounded w-24"></div>
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 mx-auto mb-3 bg-blue-50 rounded-full flex items-center justify-center text-blue-500">
              <FiMail className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No messages found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              There are no customer inquiries matching your active inbox filter.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                  <tr>
                    <th scope="col" className="px-6 py-3.5 w-12">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Sender
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Subject
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Message Snippet
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Date
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {messages.map((msg) => {
                    const isUnread = !msg.is_read;
                    const isReplied = msg.replied;
                    const isExpanded = expandedRowId === msg.id;
                    const isDeletingThis = deletingId === msg.id;

                    const isHighlighted = String(highlightedRowId) === String(msg.id);

                    return (
                      <React.Fragment key={msg.id}>
                        <tr
                          id={`message-row-${msg.id}`}
                          className={`hover:bg-slate-50/80 transition-all cursor-pointer ${
                            isHighlighted
                              ? 'bg-blue-50/80 ring-2 ring-inset ring-blue-500'
                              : isUnread
                              ? 'bg-blue-50/20 font-medium'
                              : ''
                          }`}
                          onClick={() => toggleRowExpand(msg.id, msg.is_read)}
                        >
                          {/* Read/Unread Indicator */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`w-2.5 h-2.5 rounded-full inline-block ${
                                isUnread
                                  ? 'bg-blue-600 ring-4 ring-blue-100'
                                  : 'bg-slate-300'
                              }`}
                              title={isUnread ? 'Unread message' : 'Read'}
                            ></span>
                          </td>

                          {/* Sender */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="font-semibold text-slate-900">{msg.name}</div>
                            <div className="text-xs text-slate-500 font-normal">{msg.email}</div>
                          </td>

                          {/* Subject */}
                          <td className="px-6 py-4 whitespace-nowrap font-medium text-slate-800">
                            <div className="flex items-center gap-2">
                              <span>{msg.subject || 'General Inquiry'}</span>
                              {isReplied && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Replied
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Message Snippet */}
                          <td className="px-6 py-4 max-w-sm text-xs text-slate-500">
                            <p className="truncate">{msg.message}</p>
                          </td>

                          {/* Date */}
                          <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 font-normal">
                            {formatDate(msg.created_at)}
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
                                  onClick={() => handleDeleteMessage(msg.id)}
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
                                <button
                                  onClick={() => handleToggleRead(msg.id, msg.is_read)}
                                  className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition text-xs"
                                  title={msg.is_read ? 'Mark as Unread' : 'Mark as Read'}
                                >
                                  {msg.is_read ? 'Mark Unread' : 'Mark Read'}
                                </button>

                                <button
                                  onClick={() => openReplyModal(msg)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition shadow-sm"
                                  title="Send Reply Email via System"
                                >
                                  <FiSend className="w-3 h-3" />
                                  <span>Reply</span>
                                </button>

                                <button
                                  onClick={() => setDeletingId(msg.id)}
                                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                                  title="Delete message"
                                >
                                  <FiTrash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>

                        {/* Expanded Message Detail Row */}
                        {isExpanded && (
                          <tr className="bg-slate-50/90 border-b border-slate-200">
                            <td colSpan={6} className="px-8 py-5">
                              <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                                  <div className="space-y-0.5">
                                    <h4 className="font-bold text-slate-900 text-base">
                                      {msg.subject || 'Inquiry without Subject'}
                                    </h4>
                                    <div className="text-xs text-slate-500 flex items-center gap-3">
                                      <span>From: <strong>{msg.name}</strong> ({msg.email})</span>
                                      {msg.phone && <span>• Tel: {msg.phone}</span>}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => handleToggleReplied(msg.id, msg.replied)}
                                      className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                                        msg.replied
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                      }`}
                                    >
                                      {msg.replied ? '✓ Marked Replied' : 'Mark as Replied'}
                                    </button>

                                    <button
                                      onClick={() => openReplyModal(msg)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm"
                                    >
                                      <FiSend className="w-3 h-3" />
                                      <span>Send Email Reply</span>
                                    </button>
                                  </div>
                                </div>

                                <div className="bg-white p-4 rounded-xl border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed shadow-inner">
                                  {msg.message}
                                </div>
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

            {/* Mobile Responsive Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {messages.map((msg) => {
                const isUnread = !msg.is_read;
                const isReplied = msg.replied;
                const isExpanded = expandedRowId === msg.id;
                const isHighlighted = String(highlightedRowId) === String(msg.id);

                return (
                  <div
                    key={msg.id}
                    id={`message-card-${msg.id}`}
                    className={`p-4 space-y-3 transition-all ${
                      isHighlighted
                        ? 'bg-blue-50/80 ring-2 ring-inset ring-blue-500'
                        : isUnread
                        ? 'bg-blue-50/20'
                        : ''
                    }`}
                    onClick={() => toggleRowExpand(msg.id, msg.is_read)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                        {isUnread && <span className="w-2 h-2 rounded-full bg-blue-600"></span>}
                        <span>{msg.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatDate(msg.created_at)}
                      </span>
                    </div>

                    <div className="text-xs font-medium text-slate-800">
                      {msg.subject || 'No Subject'}
                    </div>

                    <p className={`text-xs text-slate-600 ${!isExpanded ? 'line-clamp-2' : ''}`}>
                      {msg.message}
                    </p>

                    <div
                      className="pt-2 flex items-center justify-between"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          isReplied
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isReplied ? 'Replied' : 'Pending Response'}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openReplyModal(msg)}
                          className="px-2.5 py-1 bg-slate-900 text-white rounded-lg text-xs font-medium flex items-center gap-1 hover:bg-slate-800 transition"
                        >
                          <FiSend className="w-3 h-3" />
                          <span>Reply</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
              <div>
                Showing <span className="font-semibold text-slate-900">{messages.length > 0 ? (page - 1) * limit + 1 : 0}</span> to{' '}
                <span className="font-semibold text-slate-900">
                  {Math.min(page * limit, total)}
                </span>{' '}
                of <span className="font-semibold text-slate-900">{total}</span> inquiries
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

      {/* Reply Email Composer Modal */}
      {replyModalMsg && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FiMail className="w-5 h-5 text-red-500" />
                <h3 className="font-bold text-sm">Send Official Email Reply</h3>
              </div>
              <button
                onClick={() => setReplyModalMsg(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendReply} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Recipient</label>
                <div className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800">
                  {replyModalMsg.name} &lt;{replyModalMsg.email}&gt;
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Subject</label>
                <input
                  type="text"
                  required
                  value={replySubject}
                  onChange={(e) => setReplySubject(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Customer's Original Message
                </label>
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 max-h-24 overflow-y-auto italic">
                  "{replyModalMsg.message}"
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Your Reply *
                </label>
                <textarea
                  required
                  rows={6}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Type your response here..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReplyModalMsg(null)}
                  disabled={isSendingReply}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSendingReply}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <FiSend className="w-3.5 h-3.5" />
                  <span>{isSendingReply ? 'Sending Email...' : 'Send Email'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
