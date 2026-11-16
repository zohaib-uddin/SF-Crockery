import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiArrowLeft,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiShoppingBag,
  FiShield,
  FiCalendar,
  FiDollarSign,
  FiTrash2,
  FiCheck,
  FiX,
  FiClock,
  FiCheckCircle,
  FiPackage,
  FiTruck,
  FiXCircle,
  FiAlertCircle,
  FiArrowUpRight,
} from 'react-icons/fi';
import api from '../../utils/api.js';

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    bg: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
    icon: FiClock,
  },
  processing: {
    label: 'Processing',
    bg: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    icon: FiPackage,
  },
  shipped: {
    label: 'Shipped',
    bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    icon: FiTruck,
  },
  delivered: {
    label: 'Delivered',
    bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    icon: FiCheckCircle,
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    icon: FiXCircle,
  },
};

export const CustomerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customerData, setCustomerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [roleUpdating, setRoleUpdating] = useState(false);

  // Delete customer state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchCustomerDetails = async () => {
    setLoading(true);
    try {
      // Fetch via backend endpoint
      const res = await api.get(`/admin/users/${id}`);
      if (res.data?.success && res.data.data) {
        setCustomerData(res.data.data);
      } else {
        // Fallback: search users list
        const usersRes = await api.get('/admin/users');
        if (usersRes.data?.success && usersRes.data.data?.length > 0) {
          const match = usersRes.data.data.find((u) => String(u.id) === String(id));
          if (match) {
            setCustomerData({
              user: match,
              addresses: [],
              orders: [],
              stats: {
                totalOrders: match.ordersCount || match.orders_count || 0,
                totalSpent: match.totalSpent || 0,
              },
            });
          } else {
            setCustomerData(null);
          }
        } else {
          setCustomerData(null);
        }
      }
    } catch (err) {
      console.error('Failed to load customer details:', err);
      // Fallback search
      try {
        const usersRes = await api.get('/admin/users');
        const match = usersRes.data?.data?.find((u) => String(u.id) === String(id));
        if (match) {
          setCustomerData({
            user: match,
            addresses: [],
            orders: [],
            stats: {
              totalOrders: match.ordersCount || 0,
              totalSpent: match.totalSpent || 0,
            },
          });
        } else {
          setCustomerData(null);
        }
      } catch {
        setCustomerData(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchCustomerDetails();
    }
  }, [id]);

  const handleRoleToggle = async () => {
    if (!customerData?.user) return;
    const currentRole = customerData.user.role;
    const newRole = currentRole === 'admin' ? 'customer' : 'admin';

    setRoleUpdating(true);
    try {
      const res = await api.put(`/admin/users/${id}/role`, { role: newRole });
      if (res.data?.success) {
        toast.success(`Customer role updated to '${newRole}'.`);
        setCustomerData((prev) => ({
          ...prev,
          user: { ...prev.user, role: newRole },
        }));
      } else {
        toast.error(res.data?.message || 'Failed to update role.');
      }
    } catch (err) {
      console.error('Role update error:', err);
      toast.error(err.response?.data?.message || 'Failed to update user role.');
    } finally {
      setRoleUpdating(false);
    }
  };

  const handleDeleteUser = async () => {
    setIsDeleting(true);
    try {
      const res = await api.delete(`/admin/users/${id}`);
      if (res.data?.success) {
        toast.success('Customer account deleted successfully.');
        navigate('/admin/customers');
      } else {
        toast.error(res.data?.message || 'Failed to delete customer.');
      }
    } catch (err) {
      console.error('Delete error:', err);
      toast.error(err.response?.data?.message || 'Failed to delete customer.');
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

  const formatPrice = (val) => {
    const num = parseFloat(val) || 0;
    return `₨ ${num.toLocaleString('en-PK')}`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-slate-200 rounded w-64 animate-pulse"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-64 bg-slate-100 rounded-xl animate-pulse"></div>
          <div className="h-64 bg-slate-100 rounded-xl animate-pulse"></div>
          <div className="h-64 bg-slate-100 rounded-xl animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (!customerData || !customerData.user) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8">
        <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <FiAlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Customer Not Found</h2>
        <p className="text-sm text-slate-500 mt-2 mb-6">
          The requested customer profile #{id} was not found or was recently deleted.
        </p>
        <Link
          to="/admin/customers"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition"
        >
          <FiArrowLeft className="w-4 h-4" />
          <span>Return to Customers</span>
        </Link>
      </div>
    );
  }

  const { user, addresses = [], orders = [], stats = {} } = customerData;
  const isAdmin = user.role === 'admin';

  return (
    <div className="space-y-6 pb-12">
      {/* Breadcrumb Navigation & Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link to="/admin/dashboard" className="hover:text-slate-800 transition">
              Dashboard
            </Link>
            <span>/</span>
            <Link to="/admin/customers" className="hover:text-slate-800 transition">
              Customers
            </Link>
            <span>/</span>
            <span className="text-slate-900 font-semibold">{user.fullName || 'User Profile'}</span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/customers"
              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition"
              title="Back to Customers"
            >
              <FiArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {user.fullName || 'Customer Profile'}
            </h1>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                isAdmin
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <FiShield className="w-3 h-3" />
              {isAdmin ? 'Administrator' : 'Customer'}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            onClick={handleRoleToggle}
            disabled={roleUpdating}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-700 transition shadow-sm disabled:opacity-50"
          >
            <FiShield className="w-4 h-4 text-purple-600" />
            <span>{isAdmin ? 'Demote to Customer' : 'Promote to Admin'}</span>
          </button>

          {showDeleteConfirm ? (
            <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 p-1.5 rounded-lg">
              <span className="text-xs text-rose-700 font-medium px-1">Confirm delete?</span>
              <button
                onClick={handleDeleteUser}
                disabled={isDeleting}
                className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded transition"
              >
                Yes, Delete
              </button>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeleting}
                className="px-2 py-1 text-xs text-slate-600 hover:bg-slate-200 rounded transition"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-rose-600 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition shadow-sm"
            >
              <FiTrash2 className="w-4 h-4" />
              <span>Delete Account</span>
            </button>
          )}
        </div>
      </div>

      {/* Profile Overview Card & Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Customer Profile Box */}
        <div className="md:col-span-8 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-slate-100">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-2xl font-bold uppercase shadow-md flex-shrink-0">
              {user.fullName ? user.fullName.charAt(0) : user.email ? user.email.charAt(0) : 'U'}
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900">{user.fullName || 'Valued Customer'}</h2>
              <div className="text-sm text-slate-500 flex items-center gap-2">
                <FiMail className="w-4 h-4 text-slate-400" />
                <a href={`mailto:${user.email}`} className="text-blue-600 hover:underline">
                  {user.email}
                </a>
              </div>
              <div className="text-xs text-slate-400 font-mono">
                System ID: {user.id}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 text-sm">
            <div>
              <span className="block text-xs font-medium text-slate-400">Phone Contact</span>
              <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                <FiPhone className="w-3.5 h-3.5 text-slate-400" />
                {user.phone || 'No phone attached'}
              </span>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-400">Account Created</span>
              <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                <FiCalendar className="w-3.5 h-3.5 text-slate-400" />
                {formatDate(user.createdAt || user.created_at)}
              </span>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-400">Security Clearance</span>
              <span className="font-semibold text-slate-800 capitalize flex items-center gap-1.5 mt-0.5">
                <FiShield className="w-3.5 h-3.5 text-purple-600" />
                {user.role} Privilege
              </span>
            </div>
          </div>
        </div>

        {/* Stats Summary Cards */}
        <div className="md:col-span-4 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Orders Placed
            </span>
            <div className="text-3xl font-bold text-slate-900 mt-2 flex items-center justify-between">
              <span>{stats.totalOrders ?? orders.length}</span>
              <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <FiShoppingBag className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Lifetime customer order volume</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Revenue Contributed
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-2 flex items-center justify-between">
              <span>{formatPrice(stats.totalSpent || 0)}</span>
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FiDollarSign className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">Cumulative spent on SF Crockery</p>
          </div>
        </div>
      </div>

      {/* Saved Addresses Section */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FiMapPin className="w-5 h-5 text-slate-600" />
            Saved Shipping Destinations ({addresses.length})
          </h3>
          <span className="text-xs text-slate-400">Maintained by customer in profile</span>
        </div>

        {addresses.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-500">
            No saved shipping addresses found for this profile yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {addresses.map((addr, idx) => (
              <div
                key={addr.id || idx}
                className={`p-4 rounded-xl border transition ${
                  addr.is_primary || addr.isPrimary
                    ? 'border-blue-400 bg-blue-50/20'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-slate-900 text-sm">
                    {addr.full_name || user.fullName}
                  </span>
                  {(addr.is_primary || addr.isPrimary) && (
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-blue-600 text-white">
                      Primary
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <div>{addr.address}</div>
                  <div>
                    {[addr.city, addr.postal_code || addr.postalCode, addr.country || 'Pakistan']
                      .filter(Boolean)
                      .join(', ')}
                  </div>
                  {addr.phone && <div className="text-slate-400 pt-1">Tel: {addr.phone}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Customer's Recent Orders History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/75 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FiShoppingBag className="w-5 h-5 text-slate-600" />
            Recent Order History ({orders.length})
          </h3>
          <span className="text-xs text-slate-500">Directly associated with this account</span>
        </div>

        {orders.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No historical orders found for this customer.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50/50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500 tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-3.5">
                    Order #
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Date
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Order Status
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Payment Method
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Total Amount
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((ord) => {
                  const statusInfo = STATUS_CONFIG[ord.status] || {
                    label: ord.status,
                    bg: 'bg-slate-100 text-slate-700 border-slate-200',
                    dot: 'bg-slate-400',
                    icon: FiClock,
                  };
                  const StatusIcon = statusInfo.icon;

                  return (
                    <tr key={ord.id || ord.orderNumber} className="hover:bg-slate-50/50 transition">
                      <td className="px-6 py-4 font-semibold text-slate-900 whitespace-nowrap">
                        <Link
                          to={`/admin/orders/${ord.id || ord.orderNumber}`}
                          className="hover:text-blue-600 flex items-center gap-1"
                        >
                          <span>#{ord.orderNumber || ord.order_number || ord.id}</span>
                          <FiArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                        {formatDate(ord.createdAt || ord.created_at)}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusInfo.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></span>
                          <StatusIcon className="w-3 h-3" />
                          {statusInfo.label}
                        </span>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-xs font-medium text-slate-700 capitalize">
                        {ord.paymentMethod || ord.payment_method || 'COD'}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap font-bold text-slate-900">
                        {formatPrice(ord.totalAmount || ord.total_amount)}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <Link
                          to={`/admin/orders/${ord.id || ord.orderNumber}`}
                          className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition"
                        >
                          View Order
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
