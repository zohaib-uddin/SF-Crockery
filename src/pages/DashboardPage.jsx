import React, { useState } from 'react';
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
  X
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice } from '../utils/formatters.ts';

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
  } = useStore();

  const [activeTab, setActiveTab] = useState('orders'); // 'profile' | 'orders' | 'wishlist'
  const [selectedOrderModal, setSelectedOrderModal] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: user?.city || '',
  });

  React.useEffect(() => {
    if (user) {
      fetchUserOrders();
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
      });
    }
  }, [user, fetchUserOrders]);

  const handleProfileSave = (e) => {
    e.preventDefault();
    updateUserProfile(profileForm);
    setIsEditingProfile(false);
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
      <div className="mb-8">
        <h1 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight">
          Customer Account Dashboard
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Manage your orders, profile settings, and favorite crockery items.
        </p>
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
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-bold ${
                activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
              }`}>
                {orders.length}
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
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums font-bold ${
                activeTab === 'wishlist' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
              }`}>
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
                <span className="text-xs text-gray-500">{orders.length} order{orders.length === 1 ? '' : 's'} placed</span>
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
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Items</th>
                        <th className="py-3 px-3">Total Amount</th>
                        <th className="py-3 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {orders.map((ord) => {
                        const statusColors = {
                          Processing: 'bg-amber-50 text-amber-800 border-amber-200',
                          Shipped: 'bg-blue-50 text-blue-800 border-blue-200',
                          Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                          Cancelled: 'bg-red-50 text-red-800 border-red-200',
                        };

                        return (
                          <tr key={ord.id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3.5 px-3 font-mono font-bold text-gray-900">
                              {ord.id}
                            </td>
                            <td className="py-3.5 px-3 text-gray-600">
                              {ord.date}
                            </td>
                            <td className="py-3.5 px-3">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusColors[ord.status] || 'bg-gray-100 text-gray-700'}`}>
                                {ord.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-gray-600">
                              {ord.items.reduce((s, it) => s + it.quantity, 0)} pcs
                            </td>
                            <td className="py-3.5 px-3 font-bold text-gray-950 tabular-nums">
                              {formatPrice(ord.total)}
                            </td>
                            <td className="py-3.5 px-3 text-right">
                              <button
                                onClick={() => setSelectedOrderModal(ord)}
                                className="px-3 py-1 bg-gray-100 hover:bg-black hover:text-white text-gray-800 text-[11px] font-bold rounded transition-colors cursor-pointer"
                              >
                                View Details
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

          {/* TAB 2: PROFILE SECTION */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <h2 className="text-base font-bold text-gray-900 uppercase tracking-wide">
                  Profile Information
                </h2>
                {!isEditingProfile && (
                  <button
                    onClick={() => setIsEditingProfile(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-semibold hover:bg-gray-50 transition-colors"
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
                      required
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Default Address</label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                      className="w-full px-3.5 py-2 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-gray-800"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-5 py-2 border border-gray-300 text-xs font-semibold rounded-lg hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Full Name</p>
                    <p className="text-sm font-bold text-gray-900">{user?.name || 'Zohaib Uddin'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email Address</p>
                    <p className="text-sm font-semibold text-gray-900">{user?.email || 'zohaibuddin3768@gmail.com'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Phone</p>
                    <p className="text-sm font-semibold text-gray-900">{user?.phone || '+92 305 7157770'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Primary Delivery Address</p>
                    <p className="text-sm font-semibold text-gray-900">{user?.address || 'Dhedhi Business Avenue, SITE Area'}, {user?.city || 'Karachi'}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WISHLIST SECTION */}
          {activeTab === 'wishlist' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <h2 className="text-base font-bold text-gray-900 uppercase tracking-wide">
                  Saved Crockery Wishlist
                </h2>
                <span className="text-xs text-gray-500">{wishlist.length} item{wishlist.length === 1 ? '' : 's'}</span>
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
                    <div key={item.id} className="border border-gray-200 rounded-xl p-3 flex flex-col justify-between group hover:shadow-md transition-shadow">
                      <div>
                        <div className="relative aspect-square bg-gray-50 rounded-lg overflow-hidden mb-2">
                          <img
                            src={item.imageUrl || item.image}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          <button
                            onClick={() => toggleWishlist(item)}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-red-600 hover:bg-red-50 transition-colors shadow-2xs"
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
                        className="mt-3 w-full py-1.5 bg-black hover:bg-gray-800 text-white text-[11px] font-bold rounded-md flex items-center justify-center gap-1.5 transition-colors"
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

      {/* Order Details Modal */}
      {selectedOrderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedOrderModal(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-2xs"
          />
          <div className="relative bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4 z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">Order #{selectedOrderModal.id}</h3>
                <p className="text-[11px] text-gray-400">{selectedOrderModal.date} · {selectedOrderModal.paymentMethod}</p>
              </div>
              <button
                onClick={() => setSelectedOrderModal(null)}
                className="p-1 rounded-full text-gray-400 hover:text-black hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items */}
            <div className="space-y-2.5 max-h-56 overflow-y-auto divide-y divide-gray-100 pr-1">
              {selectedOrderModal.items.map((it) => (
                <div key={it.product.id} className="pt-2 first:pt-0 flex items-center gap-3">
                  <img
                    src={it.product.imageUrl || it.product.image}
                    alt={it.product.title}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded object-cover border border-gray-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-900 truncate">{it.product.title}</p>
                    <p className="text-[10px] text-gray-400">Qty: {it.quantity} × {formatPrice(it.product.discountedPrice)}</p>
                  </div>
                  <span className="text-xs font-bold text-gray-950">
                    {formatPrice(it.product.discountedPrice * it.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Address */}
            <div className="p-3 bg-gray-50 rounded-lg text-xs text-gray-600 space-y-0.5">
              <p className="font-bold text-gray-900">Ship To:</p>
              <p>{selectedOrderModal.shippingAddress.fullName} · {selectedOrderModal.shippingAddress.phone}</p>
              <p>{selectedOrderModal.shippingAddress.address}, {selectedOrderModal.shippingAddress.city}</p>
            </div>

            {/* Total */}
            <div className="flex justify-between items-center text-sm font-bold text-gray-950 pt-2 border-t border-gray-100">
              <span>Total Paid:</span>
              <span>{formatPrice(selectedOrderModal.total)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default DashboardPage;
