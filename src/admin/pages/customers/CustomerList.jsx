import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiUsers,
  FiSearch,
  FiFilter,
  FiEye,
  FiTrash2,
  FiShield,
  FiUserCheck,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiAlertCircle,
  FiCheck,
  FiX,
  FiShoppingBag,
} from 'react-icons/fi';
import api from '../../utils/api.js';

export const CustomerList = () => {
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight') || '';
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Search & Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);

  // Role updating state
  const [updatingRoleId, setUpdatingRoleId] = useState(null);

  // Inline delete confirmation state (no window.confirm)
  const [deletingId, setDeletingId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCustomers = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setIsRefreshing(true);
    else setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', (highlightId ? 100 : limit).toString());
      if (search.trim()) params.append('search', search.trim());
      if (roleFilter) params.append('role', roleFilter);

      const res = await api.get(`/admin/users?${params.toString()}`);

      if (res.data?.success) {
        setCustomers(res.data.data || []);
        setTotal(res.data.meta?.total || (res.data.data ? res.data.data.length : 0));
      } else {
        setCustomers([]);
        setTotal(0);
      }
    } catch (err) {
      console.error('Failed to load customers:', err);
      toast.error('Unable to fetch customer list from server.');
      setCustomers([]);
      setTotal(0);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [page, roleFilter, highlightId]);

  useEffect(() => {
    if (!highlightId || loading || customers.length === 0) return;
    const el = document.querySelector(`[data-highlight-id="${highlightId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightId, loading, customers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCustomers();
  };

  const handleRoleChange = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'customer' : 'admin';
    setUpdatingRoleId(userId);

    try {
      const res = await api.put(`/admin/users/${userId}/role`, {
        role: newRole,
      });

      if (res.data?.success) {
        toast.success(`Role updated: customer is now ${newRole}!`);
        setCustomers((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
        );
      } else {
        toast.error(res.data?.message || 'Failed to update user role.');
      }
    } catch (err) {
      console.error('Failed to change role:', err);
      const msg = err.response?.data?.message || 'Action failed. Admin privileges required.';
      toast.error(msg);
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const handleDeleteCustomer = async (userId) => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/users/${userId}`);

      if (res.data?.success) {
        toast.success('Customer account deleted successfully.');
        setCustomers((prev) => prev.filter((u) => u.id !== userId));
        setTotal((prev) => Math.max(0, prev - 1));
        setDeletingId(null);
      } else {
        toast.error(res.data?.message || 'Failed to delete customer.');
      }
    } catch (err) {
      console.error('Failed to delete customer:', err);
      const msg = err.response?.data?.message || 'Failed to delete customer account.';
      toast.error(msg);
    } finally {
      setIsDeleting(false);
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
            <FiUsers className="w-6 h-6 text-slate-700" />
            Customer Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            View registered user profiles, manage administrative roles, and monitor order counts.
          </p>
        </div>

        <button
          onClick={() => fetchCustomers(true)}
          disabled={loading || isRefreshing}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors shadow-sm disabled:opacity-50 self-start sm:self-auto"
        >
          <FiRefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative">
            <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by full name or email address..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 transition"
            />
          </div>

          <div className="md:col-span-3 relative">
            <FiFilter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-8 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-800 bg-white transition cursor-pointer appearance-none"
            >
              <option value="">All Account Roles</option>
              <option value="customer">Customers Only</option>
              <option value="admin">Administrators Only</option>
            </select>
          </div>

          <div className="md:col-span-1">
            <button
              type="submit"
              className="w-full h-full py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition shadow-sm flex items-center justify-center"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Customer Data Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3">
                <div className="h-5 bg-slate-200 rounded w-40"></div>
                <div className="h-5 bg-slate-200 rounded w-48"></div>
                <div className="h-5 bg-slate-200 rounded w-24"></div>
                <div className="h-5 bg-slate-200 rounded w-16"></div>
                <div className="h-5 bg-slate-200 rounded w-24"></div>
              </div>
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-14 h-14 mx-auto mb-3 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
              <FiUsers className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">No customers found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              No registered user records match your search query or role filter.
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
                      Customer
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Contact Info
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Account Role
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-center">
                      Total Orders
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Joined Date
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((cust) => {
                    const isAdmin = cust.role === 'admin';
                    const isDeletingThis = deletingId === cust.id;
                    const isUpdatingThisRole = updatingRoleId === cust.id;
                    const isHighlighted = highlightId && String(cust.id) === String(highlightId);

                    return (
                      <tr
                        key={cust.id}
                        data-highlight-id={cust.id}
                        className={`transition-colors ${
                          isHighlighted
                            ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400'
                            : 'hover:bg-slate-50/75'
                        }`}
                      >
                        {/* Name & Avatar */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-bold uppercase shadow-sm flex-shrink-0">
                              {cust.fullName ? cust.fullName.charAt(0) : cust.email ? cust.email.charAt(0) : 'U'}
                            </div>
                            <div>
                              <Link
                                to={`/admin/customers/${cust.id}`}
                                className="font-semibold text-slate-900 hover:text-blue-600 transition block"
                              >
                                {cust.fullName || 'Registered User'}
                              </Link>
                              <span className="text-[11px] text-slate-400 font-mono">
                                ID: {String(cust.id).substring(0, 8)}...
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Contact Info */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-slate-800 font-medium">{cust.email}</div>
                          <div className="text-xs text-slate-400">{cust.phone || 'No phone on file'}</div>
                        </td>

                        {/* Role Badge & Quick Change */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleRoleChange(cust.id, cust.role)}
                            disabled={isUpdatingThisRole}
                            title={isAdmin ? 'Click to demote to Customer' : 'Click to promote to Admin'}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                              isAdmin
                                ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            <FiShield className="w-3 h-3" />
                            <span>{isAdmin ? 'Admin' : 'Customer'}</span>
                            {isUpdatingThisRole && <span className="animate-spin text-xs">↻</span>}
                          </button>
                        </td>

                        {/* Total Orders Count */}
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800">
                            <FiShoppingBag className="w-3 h-3 text-slate-500" />
                            {cust.ordersCount ?? cust.orders_count ?? 0}
                          </span>
                        </td>

                        {/* Joined Date */}
                        <td className="px-6 py-4 whitespace-nowrap text-slate-500 text-xs">
                          {formatDate(cust.createdAt || cust.created_at)}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          {isDeletingThis ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 p-1 rounded-lg">
                              <span className="text-[11px] font-medium text-rose-700 px-1">
                                Delete user?
                              </span>
                              <button
                                onClick={() => handleDeleteCustomer(cust.id)}
                                disabled={isDeleting}
                                className="p-1 text-white bg-rose-600 hover:bg-rose-700 rounded text-xs transition"
                                title="Confirm deletion"
                              >
                                <FiCheck className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeletingId(null)}
                                disabled={isDeleting}
                                className="p-1 text-slate-600 hover:bg-slate-200 rounded text-xs transition"
                                title="Cancel"
                              >
                                <FiX className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <Link
                                to={`/admin/customers/${cust.id}`}
                                className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
                                title="View Customer Profile"
                              >
                                <FiEye className="w-4 h-4" />
                              </Link>
                              <button
                                onClick={() => setDeletingId(cust.id)}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition"
                                title="Delete Customer Account"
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
              {customers.map((cust) => {
                const isHighlighted = highlightId && String(cust.id) === String(highlightId);
                return (
                  <div
                    key={cust.id}
                    data-highlight-id={cust.id}
                    className={`p-4 space-y-3 ${
                      isHighlighted ? 'bg-amber-50/80 ring-2 ring-inset ring-amber-400' : ''
                    }`}
                  >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs font-bold uppercase">
                        {cust.fullName ? cust.fullName.charAt(0) : 'U'}
                      </div>
                      <div>
                        <Link
                          to={`/admin/customers/${cust.id}`}
                          className="font-bold text-slate-900 hover:underline"
                        >
                          {cust.fullName || 'Registered User'}
                        </Link>
                        <div className="text-xs text-slate-400">{cust.email}</div>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${
                        cust.role === 'admin'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {cust.role}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span>Orders: {cust.ordersCount ?? cust.orders_count ?? 0}</span>
                    <span>Joined: {formatDate(cust.createdAt || cust.created_at)}</span>
                  </div>

                    <div className="pt-2 flex justify-end gap-2">
                      <Link
                        to={`/admin/customers/${cust.id}`}
                        className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
              <div>
                Showing <span className="font-semibold text-slate-900">{customers.length > 0 ? (page - 1) * limit + 1 : 0}</span> to{' '}
                <span className="font-semibold text-slate-900">
                  {Math.min(page * limit, total)}
                </span>{' '}
                of <span className="font-semibold text-slate-900">{total}</span> customers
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
