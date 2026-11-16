import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Package,
  Heart,
  LogOut,
  Edit2,
  CheckCircle2,
  Clock,
  Truck,
  Eye,
  Trash2,
  ShoppingCart,
  X,
  MapPin,
  Plus,
  Compass,
  Check,
  Download
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice } from '../utils/formatters.ts';
import { downloadOrderInvoicePdf } from '../utils/invoiceGenerator.ts';

const PAKISTANI_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Abbottabad',
  'Bahawalpur',
  'Sukkur',
  'Larkana',
  'Sargodha',
  'Mirpur',
  'Sheikhupura',
  'Rahim Yar Khan',
  'Jhang',
  'Mardan',
  'Gujrat',
  'Kasur',
  'Dera Ghazi Khan',
  'Nawabshah',
  'Mingora',
  'Okara',
  'Chiniot',
  'Kamoke',
  'Sadiqabad',
  'Turbat',
  'Muzaffargarh',
  'Burewala',
  'Jacobabad',
  'Shikarpur',
  'Kohat',
  'Hafizabad',
  'Khanewal',
  'Attock',
  'Wah Cantt',
  'Vehari',
];

const PAKISTANI_PROVINCES = [
  'Sindh',
  'Punjab',
  'Khyber Pakhtunkhwa',
  'Balochistan',
  'Islamabad Capital Territory',
  'Azad Jammu & Kashmir',
  'Gilgit-Baltistan',
];

const EMPTY_ADDRESS_FORM = {
  full_name: '',
  phone: '',
  street_address: '',
  house_apartment: '',
  landmark: '',
  address: '',
  city: '',
  province: '',
  postal_code: '',
  country: 'Pakistan',
  is_primary: false,
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const {
    user,
    logout,
    orders,
    wishlist,
    toggleWishlist,
    addToCart,
    updateUserProfile,
    fetchUserOrders,
    fetchWishlist,
    addToast
  } = useStore();

  const [activeTab, setActiveTab] = useState('orders'); // 'orders' | 'profile' | 'addresses' | 'wishlist'
  const [selectedOrderModal, setSelectedOrderModal] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
  });

  const [isSaving, setIsSaving] = useState(false);

  // Address Management State
  const [addresses, setAddresses] = useState([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [deletingAddressId, setDeletingAddressId] = useState(null);
  const [addressError, setAddressError] = useState(null);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS_FORM);

  const fetchAddresses = async () => {
    const token = localStorage.getItem('customer_token');
    if (!token) return;
    setIsLoadingAddresses(true);
    try {
      const res = await fetch('/api/addresses', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data?.success && Array.isArray(data?.data)) {
        setAddresses(data.data);
      }
    } catch (err) {
      console.warn('Address fetch notice:', err);
    } finally {
      setIsLoadingAddresses(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserOrders();
      fetchWishlist();
      fetchAddresses();
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
      });
    }
  }, [user]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateUserProfile(profileForm);
      setIsEditingProfile(false);
      addToast('Profile updated successfully!', 'success');
    } catch (_) {
      addToast('Failed to update profile.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressError(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      is_primary: addresses.length === 0,
    });
    setIsAddressModalOpen(true);
  };

  const handleOpenEditAddress = (addr) => {
    setEditingAddressId(addr.id);
    setAddressError(null);
    setAddressForm({
      full_name: addr.full_name || addr.fullName || '',
      phone: addr.phone || '',
      street_address: addr.street_address || addr.address || '',
      house_apartment: addr.house_apartment || '',
      landmark: addr.landmark || '',
      address: addr.address || '',
      city: addr.city || '',
      province: addr.province || '',
      postal_code: addr.postal_code || addr.postalCode || '',
      country: addr.country || 'Pakistan',
      is_primary: Boolean(addr.is_primary || addr.is_default),
    });
    setIsAddressModalOpen(true);
  };

  const validatePakistaniPhone = (phoneStr) => {
    const cleaned = (phoneStr || '').replace(/[\s\-\(\)]/g, '');
    return /^((\+92)|(0092)|(0)|(92))?3[0-9]{9}$/.test(cleaned);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setAddressError(null);
    const token = localStorage.getItem('customer_token');
    if (!token) return;

    if (!addressForm.full_name.trim()) {
      setAddressError('Recipient full name is required.');
      return;
    }
    if (!validatePakistaniPhone(addressForm.phone)) {
      setAddressError('Please enter a valid 11-digit Pakistani mobile number (e.g. 0300-1234567).');
      return;
    }
    if (!addressForm.street_address.trim()) {
      setAddressError('Street address is required.');
      return;
    }
    if (!addressForm.house_apartment.trim()) {
      setAddressError('House / Apartment # is required.');
      return;
    }
    if (!addressForm.landmark.trim()) {
      setAddressError('Landmark / Nearby Area is required.');
      return;
    }
    if (!addressForm.city) {
      setAddressError('Please select a city.');
      return;
    }
    if (!addressForm.province) {
      setAddressError('Please select a province.');
      return;
    }
    if (!addressForm.postal_code.trim()) {
      setAddressError('Postal code is required.');
      return;
    }

    const combinedAddress = `${addressForm.house_apartment.trim()}, ${addressForm.street_address.trim()} (Near: ${addressForm.landmark.trim()})`;
    const payload = {
      ...addressForm,
      full_name: addressForm.full_name.trim(),
      phone: addressForm.phone.trim(),
      street_address: addressForm.street_address.trim(),
      house_apartment: addressForm.house_apartment.trim(),
      landmark: addressForm.landmark.trim(),
      address: combinedAddress,
      postal_code: addressForm.postal_code.trim(),
    };

    try {
      const url = editingAddressId ? `/api/addresses/${editingAddressId}` : '/api/addresses';
      const method = editingAddressId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data?.success) {
        addToast(
          editingAddressId ? 'Address updated successfully!' : 'Delivery address added successfully!',
          'success'
        );
        setIsAddressModalOpen(false);
        fetchAddresses();

        // If marked as primary, sync only address & city to profile (never overwrite account phone)
        if (addressForm.is_primary) {
          updateUserProfile({
            address: combinedAddress,
            city: addressForm.city,
          });
        }
      } else {
        setAddressError(data?.message || 'Failed to save address.');
      }
    } catch (_) {
      setAddressError('Error saving address. Please try again.');
    }
  };

  const handleDeleteAddress = async (id) => {
    const token = localStorage.getItem('customer_token');
    if (!token) return;

    try {
      const res = await fetch(`/api/addresses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data?.success) {
        addToast('Address deleted successfully.', 'info');
        setDeletingAddressId(null);
        fetchAddresses();
      } else {
        addToast(data?.message || 'Failed to delete address.', 'error');
      }
    } catch (_) {
      addToast('Error deleting address.', 'error');
    }
  };

  const handleSetPrimaryAddress = async (addr) => {
    const token = localStorage.getItem('customer_token');
    if (!token) return;

    try {
      const res = await fetch(`/api/addresses/${addr.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ is_primary: true }),
      });
      const data = await res.json();
      if (data?.success) {
        addToast('Primary delivery address updated!', 'success');
        fetchAddresses();
        updateUserProfile({
          address: addr.address,
          city: addr.city,
        });
      }
    } catch (_) {
      addToast('Failed to update default address.', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center mx-auto">
          <User className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Please Sign In</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Sign in to your customer account to view your past orders, active shipments, and saved details.
        </p>
        <div className="pt-2">
          <Link
            to="/login"
            className="inline-block px-6 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-gray-800 transition-colors shadow-sm"
          >
            Sign In to Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight">
            Customer Account Dashboard
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Manage your orders, delivery addresses, profile settings, and favorite crockery items.
          </p>
        </div>
        <Link
          to="/track-order"
          className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-black hover:text-white text-gray-800 text-xs font-bold rounded-lg transition-colors shrink-0"
        >
          <Compass className="w-4 h-4 text-red-600" />
          <span>Track Live Order</span>
        </Link>
      </div>

      {/* Two-Column Sidebar Navigation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar Menu */}
        <aside className="lg:col-span-3 bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-2">
          {/* User Brief Card */}
          <div className="p-3 bg-gray-50 rounded-lg flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs font-bold text-gray-900 truncate">{user?.name || 'Customer'}</h3>
              <p className="text-[10px] text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-black text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-black'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Package className="w-4 h-4" />
                <span>My Orders</span>
              </div>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-bold ${
                  activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {orders.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('addresses')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'addresses'
                  ? 'bg-black text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-black'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4" />
                <span>Delivery Addresses</span>
              </div>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-bold ${
                  activeTab === 'addresses' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {addresses.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-black text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-black'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profile Settings</span>
            </button>

            <button
              onClick={() => setActiveTab('wishlist')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                activeTab === 'wishlist'
                  ? 'bg-black text-white'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-black'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Heart className="w-4 h-4" />
                <span>Wishlist</span>
              </div>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-bold ${
                  activeTab === 'wishlist' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {wishlist.length}
              </span>
            </button>

            <div className="pt-2 border-t border-gray-100 mt-2">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Right Main Panel */}
        <main className="lg:col-span-9 bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm">
          {/* TAB 1: MY ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <h2 className="text-base font-bold text-gray-900 uppercase tracking-wide">
                  My Orders History
                </h2>
                <span className="text-xs text-gray-500">
                  {orders.length} order{orders.length === 1 ? '' : 's'} placed
                </span>
              </div>

              {orders.length === 0 ? (
                /* Empty Orders State */
                <div className="py-12 text-center space-y-3">
                  <div className="w-14 h-14 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                    <Package className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900">No Orders Placed Yet</h3>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto">
                    You haven't ordered any items yet. Start shopping our premium tableware collections!
                  </p>
                  <Link
                    to="/"
                    className="inline-block mt-2 px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-gray-800 transition-colors"
                  >
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider text-[10px] border-b border-gray-200">
                      <tr>
                        <th className="py-3 px-3">Order ID</th>
                        <th className="py-3 px-3">Date</th>
                        <th className="py-3 px-3">Order Status</th>
                        <th className="py-3 px-3">Payment Status</th>
                        <th className="py-3 px-3">Total Amount</th>
                        <th className="py-3 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {orders.map((ord) => {
                        const statusColors = {
                          Pending: 'bg-amber-50 text-amber-800 border-amber-200',
                          Processing: 'bg-blue-50 text-blue-800 border-blue-200',
                          Shipped: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                          Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                          Cancelled: 'bg-red-50 text-red-800 border-red-200',
                        };

                        const payStatus = ord.paymentStatus || (ord.paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Paid');
                        const payColor =
                          payStatus === 'Paid'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : payStatus === 'Failed'
                            ? 'bg-red-50 text-red-800 border-red-200'
                            : payStatus === 'Refunded'
                            ? 'bg-purple-50 text-purple-800 border-purple-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200';

                        return (
                          <tr key={ord.id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3.5 px-3">
                              <button
                                onClick={() => navigate(`/order/${ord.id}`)}
                                className="font-mono font-bold text-gray-900 hover:text-red-600 transition underline cursor-pointer text-left"
                                title="View full order details"
                              >
                                {ord.id}
                              </button>
                            </td>
                            <td className="py-3.5 px-3 text-gray-600">
                              {ord.date}
                            </td>
                            <td className="py-3.5 px-3">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                  statusColors[ord.status] || 'bg-gray-100 text-gray-700'
                                }`}
                              >
                                {ord.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${payColor}`}
                              >
                                {payStatus}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 font-bold text-gray-950 tabular-nums">
                              <div>{formatPrice(ord.total)}</div>
                              <div className="text-[10px] font-medium text-gray-500 mt-0.5">
                                Delivery:{' '}
                                <span className={(ord.shipping ?? 0) === 0 ? 'text-emerald-700 font-bold' : 'text-gray-700 font-semibold'}>
                                  {(ord.shipping ?? 0) === 0 ? 'FREE' : formatPrice(ord.shipping)}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-right whitespace-nowrap space-x-1.5">
                              <button
                                onClick={() => downloadOrderInvoicePdf(ord)}
                                className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold rounded transition-colors cursor-pointer inline-flex items-center gap-1"
                                title="Download Official PDF Invoice"
                              >
                                <Download className="w-3 h-3" />
                                <span>PDF</span>
                              </button>
                              <button
                                onClick={() => navigate(`/track-order?orderId=${ord.id}`)}
                                className="px-2.5 py-1 bg-red-50 hover:bg-red-600 hover:text-white text-red-700 text-[11px] font-bold rounded transition-colors cursor-pointer"
                              >
                                Track
                              </button>
                              <button
                                onClick={() => navigate(`/order/${ord.id}`)}
                                className="px-2.5 py-1 bg-gray-100 hover:bg-black hover:text-white text-gray-800 text-[11px] font-bold rounded transition-colors cursor-pointer"
                              >
                                Details
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SAVED DELIVERY ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-gray-900 uppercase tracking-wide">
                    Saved Delivery Addresses
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Manage your delivery destinations. The primary address is used for instant checkout.
                  </p>
                </div>
                <button
                  onClick={handleOpenAddAddress}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Delivery Address</span>
                </button>
              </div>

              {isLoadingAddresses ? (
                <div className="py-12 text-center text-xs text-gray-500">Loading saved addresses...</div>
              ) : addresses.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-14 h-14 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                    <MapPin className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900">No Delivery Addresses Saved</h3>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto">
                    Add your delivery address including street, city, contact number, and postal code for faster checkout.
                  </p>
                  <button
                    onClick={handleOpenAddAddress}
                    className="inline-block mt-2 px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-gray-800 transition-colors cursor-pointer"
                  >
                    + Add New Address
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`p-5 rounded-xl border transition-all relative flex flex-col justify-between ${
                        addr.is_primary
                          ? 'border-black bg-gray-50/60 ring-1 ring-black'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-gray-900">{addr.full_name}</h4>
                          {addr.is_primary ? (
                            <span className="text-[10px] font-bold text-black bg-white px-2 py-0.5 rounded-full border border-gray-300 shadow-2xs">
                              Default Delivery Address
                            </span>
                          ) : (
                            <button
                              onClick={() => handleSetPrimaryAddress(addr)}
                              className="text-[10px] font-bold text-gray-500 hover:text-black underline cursor-pointer"
                            >
                              Set as Default
                            </button>
                          )}
                        </div>

                        <div className="text-xs text-gray-600 space-y-0.5">
                          <p className="text-gray-900 font-medium">
                            {addr.house_apartment ? `${addr.house_apartment}, ` : ''}
                            {addr.street_address || addr.address}
                            {addr.landmark ? ` (Near: ${addr.landmark})` : ''}
                          </p>
                          <p>
                            {addr.city}
                            {addr.province ? `, ${addr.province}` : ''}
                            {addr.postal_code ? ` - ${addr.postal_code}` : ''}
                          </p>
                          <p className="text-gray-500">{addr.country || 'Pakistan'}</p>
                          <p className="pt-1 font-semibold text-gray-800">Phone: {addr.phone}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100 mt-4">
                        {deletingAddressId === addr.id ? (
                          <div className="flex items-center gap-2 bg-red-50 border border-red-200 px-2.5 py-1 rounded-lg">
                            <span className="text-[11px] font-semibold text-red-700">Delete address?</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(addr.id)}
                              className="px-2 py-0.5 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold rounded cursor-pointer"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingAddressId(null)}
                              className="px-2 py-0.5 bg-white border border-gray-300 text-gray-700 text-[11px] font-semibold rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => handleOpenEditAddress(addr)}
                              className="px-2.5 py-1 text-xs font-semibold text-gray-700 hover:text-black hover:bg-gray-100 rounded transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => setDeletingAddressId(addr.id)}
                              className="px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 rounded transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PROFILE SECTION */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <h2 className="text-base font-bold text-gray-900 uppercase tracking-wide">
                  Profile Information
                </h2>
                {!isEditingProfile && (
                  <button
                    onClick={() => setIsEditingProfile(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </button>
                )}
              </div>

              {isEditingProfile ? (
                <form onSubmit={handleProfileSave} className="space-y-4 max-w-lg">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address</label>
                    <input
                      type="email"
                      disabled
                      value={profileForm.email}
                      className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number (Clean)</label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="e.g. 0300-1234567"
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                    <p className="text-[10px] text-gray-400 mt-0.5">Empty by default. Update anytime.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Primary Address</label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      placeholder="Street, area"
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                      placeholder="Karachi"
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="px-5 py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-gray-800 cursor-pointer disabled:opacity-50"
                    >
                      {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-5 py-2 border border-gray-300 text-xs font-semibold rounded-lg hover:bg-gray-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Full Name</p>
                    <p className="text-sm font-bold text-gray-900">{user?.name || 'Customer'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email Address</p>
                    <p className="text-sm font-semibold text-gray-900">{user?.email || 'N/A'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Phone</p>
                    <p className="text-sm font-semibold text-gray-900">{user?.phone || 'Not provided (Empty)'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Primary Delivery Address</p>
                    <p className="text-sm font-semibold text-gray-900">
                      {(user?.address ? `${user.address}${user?.city ? ', ' + user.city : ''}` : user?.city) || 'No saved address'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: WISHLIST SECTION */}
          {activeTab === 'wishlist' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <h2 className="text-base font-bold text-gray-900 uppercase tracking-wide">
                  Saved Crockery Wishlist
                </h2>
                <span className="text-xs text-gray-500">
                  {wishlist.length} item{wishlist.length === 1 ? '' : 's'}
                </span>
              </div>

              {wishlist.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-14 h-14 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center mx-auto">
                    <Heart className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm font-bold text-gray-900">Your Wishlist is Empty</h3>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto">
                    Explore our kitchen and dining catalog and heart the pieces you love!
                  </p>
                  <Link
                    to="/"
                    className="inline-block mt-2 px-5 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-gray-800 transition-colors"
                  >
                    Explore Products
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {wishlist.map((item) => (
                    <div
                      key={item.id}
                      className="border border-gray-200 rounded-xl p-3 flex flex-col justify-between group hover:shadow-md transition-shadow bg-white"
                    >
                      <div>
                        <div className="relative aspect-square bg-gray-50 rounded-lg overflow-hidden mb-2">
                          <img
                            src={item.imageUrl || item.image}
                            alt={item.title || item.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <button
                            onClick={() => toggleWishlist(item)}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-red-600 hover:bg-red-50 transition-colors shadow-2xs cursor-pointer"
                            title="Remove from wishlist"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <h4 className="text-xs font-bold text-gray-900 line-clamp-1">{item.title || item.name}</h4>
                        <p className="text-[11px] text-gray-400">{item.category}</p>
                        <p className="text-xs font-extrabold text-gray-950 mt-1">{formatPrice(item.discountedPrice)}</p>
                      </div>

                      <button
                        onClick={() => addToCart(item, 1)}
                        className="mt-3 w-full py-1.5 bg-black hover:bg-gray-800 text-white text-[11px] font-bold rounded-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        <span>Move to Cart</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Address Add / Edit Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setIsAddressModalOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-2xs"
          />
          <div className="relative bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">
                {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
              </h3>
              <button
                onClick={() => setIsAddressModalOpen(false)}
                className="p-1 rounded-full text-gray-400 hover:text-black hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-3.5">
              {addressError && (
                <div className="p-2.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium">
                  {addressError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Recipient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.full_name}
                    onChange={(e) => setAddressForm({ ...addressForm, full_name: e.target.value })}
                    placeholder="e.g. Zohaib Uddin"
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Contact Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    placeholder="0300-1234567"
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.street_address}
                  onChange={(e) => setAddressForm({ ...addressForm, street_address: e.target.value })}
                  placeholder="Main Shahrah-e-Faisal / Sector 5"
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    House / Apartment # *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.house_apartment}
                    onChange={(e) => setAddressForm({ ...addressForm, house_apartment: e.target.value })}
                    placeholder="e.g. House # 42-B, 2nd Floor"
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Landmark / Nearby Area *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.landmark}
                    onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                    placeholder="e.g. Near Imtiaz Super Market"
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">City *</label>
                  <select
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black bg-white"
                  >
                    <option value="">Select City *</option>
                    {PAKISTANI_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Province *</label>
                  <select
                    required
                    value={addressForm.province}
                    onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black bg-white"
                  >
                    <option value="">Select Province *</option>
                    {PAKISTANI_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Postal / Zip Code *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.postal_code}
                    onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })}
                    placeholder="e.g. 75700"
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">Country</label>
                <input
                  type="text"
                  disabled
                  value="Pakistan"
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addressForm.is_primary}
                    onChange={(e) => setAddressForm({ ...addressForm, is_primary: e.target.checked })}
                    className="w-4 h-4 text-black rounded accent-black cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-gray-800">
                    Set as default delivery address
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 text-xs font-semibold rounded-lg hover:bg-gray-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  {editingAddressId ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default DashboardPage;
