import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  User,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import { useStore } from '../store/useStore.ts';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  const {
    categories,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    getCartItemCount,
    setCartOpen,
    user
  } = useStore();

  const cartItemCount = getCartItemCount();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setCategoryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on page navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/search');
    }
  };

  const handleCategorySelect = (catName: string) => {
    setSelectedCategory(catName);
    setCategoryDropdownOpen(false);
    setMobileMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
    }
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
      {/* Top Row: Flush-left Brand Logo, Centered Search Bar, Flush-right User & Cart */}
      <div className="w-full px-3 sm:px-5 py-3">
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-6">
          {/* Far Left: Brand Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 text-gray-700 hover:text-black hover:bg-gray-100 rounded-md transition-colors cursor-pointer"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <BrandLogo size="md" />
          </div>

          {/* Center: Rounded Search Bar */}
          <div className="flex justify-center min-w-0">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center w-full max-w-xl hidden sm:flex">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for products, categories, ..."
                className="w-full pl-4 pr-12 py-2.5 text-sm bg-white border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all shadow-xs"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1 top-1 bottom-1 px-4 bg-black hover:bg-gray-800 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Far Right Corner: User Login & Shopping Cart Actions */}
          <div className="flex items-center justify-end gap-4 sm:gap-5 shrink-0">
            <Link
              to={user ? '/account' : '/login'}
              className="flex items-center gap-2 text-xs sm:text-sm font-medium text-gray-700 hover:text-black transition-colors whitespace-nowrap"
            >
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-700">
                <User className="w-4 h-4" />
              </div>
              <span className="hidden md:inline whitespace-nowrap">
                {user ? user.name : 'Sign in or Sign Up'}
              </span>
            </Link>

            <button
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-800 hover:text-red-600 transition-colors cursor-pointer group whitespace-nowrap"
              aria-label={`Shopping Cart with ${cartItemCount} items`}
            >
              <div className="relative">
                <ShoppingBag className="w-6 h-6 text-gray-800 group-hover:text-red-600 transition-colors" />
                <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-xs tabular-nums">
                  {cartItemCount}
                </span>
              </div>
              <span className="hidden sm:inline font-bold text-gray-900 group-hover:text-red-600">
                Cart
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar Row (visible on small mobile screens) */}
        <div className="mt-2.5 sm:hidden">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-3 pr-10 py-2 text-xs bg-gray-50 border border-gray-300 rounded-full focus:outline-none focus:ring-1 focus:ring-black"
            />
            <button
              type="submit"
              className="absolute right-1 top-1 bottom-1 px-3 bg-black text-white rounded-full flex items-center justify-center text-xs cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Bottom Row: Flush-left Browse Categories & Navigation Links (No Call Us) */}
      <div className="hidden lg:block border-t border-gray-100 bg-white">
        <div className="w-full px-3 sm:px-5">
          <div className="flex items-center justify-start gap-7 h-11">
            {/* "BROWSE CATEGORIES" Flush Left Button */}
            <div
              className="relative shrink-0"
              ref={dropdownRef}
              onMouseEnter={() => setCategoryDropdownOpen(true)}
              onMouseLeave={() => setCategoryDropdownOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
                className="bg-black hover:bg-gray-800 text-white px-4 py-2.5 text-xs font-bold tracking-wider uppercase flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Menu className="w-4 h-4 shrink-0" />
                <span>BROWSE CATEGORIES</span>
                <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${categoryDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {categoryDropdownOpen && (
                <div className="absolute left-0 top-full mt-0.5 w-64 bg-white border border-gray-200 shadow-xl rounded-b-md py-2 z-50">
                  <button
                    onClick={() => handleCategorySelect('all')}
                    className={`w-full text-left px-4 py-2.5 text-xs font-semibold hover:bg-gray-50 flex items-center justify-between cursor-pointer ${
                      selectedCategory === 'all' ? 'text-red-600 bg-red-50/50' : 'text-gray-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-red-500" />
                      All Categories
                    </span>
                    <span className="text-[10px] text-gray-400">View All</span>
                  </button>
                  <div className="h-px bg-gray-100 my-1"></div>
                  {(categories || []).map((cat: any) => (
                    <button
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat.name)}
                      className={`w-full text-left px-4 py-2 text-xs hover:bg-gray-50 transition-colors flex items-center justify-between cursor-pointer ${
                        selectedCategory === cat.name ? 'text-red-600 font-bold bg-red-50/50' : 'text-gray-700'
                      }`}
                    >
                      <span className="truncate pr-2">{cat.name}</span>
                      <span className="text-[10px] text-gray-400 tabular-nums">({cat.products_count ?? cat.count ?? 0})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Navigation Links Aligned Left Directly Beside Browse Categories */}
            <nav className="flex items-center gap-7 text-xs font-bold uppercase tracking-wider text-gray-800">
              <Link
                to="/"
                className={`hover:text-red-600 transition-colors py-2.5 whitespace-nowrap shrink-0 ${
                  location.pathname === '/' ? 'text-red-600 border-b-2 border-red-600' : ''
                }`}
              >
                Home
              </Link>
              <Link
                to="/about"
                className={`hover:text-red-600 transition-colors py-2.5 whitespace-nowrap shrink-0 ${
                  location.pathname === '/about' ? 'text-red-600 border-b-2 border-red-600' : ''
                }`}
              >
                About Us
              </Link>
              <Link
                to="/contact"
                className={`hover:text-red-600 transition-colors py-2.5 whitespace-nowrap shrink-0 ${
                  location.pathname === '/contact' ? 'text-red-600 border-b-2 border-red-600' : ''
                }`}
              >
                Contact Us
              </Link>
              <Link
                to="/return-refund"
                className={`hover:text-red-600 transition-colors py-2.5 whitespace-nowrap shrink-0 ${
                  location.pathname === '/return-refund' ? 'text-red-600 border-b-2 border-red-600' : ''
                }`}
              >
                Return and Refund Policy
              </Link>
              <Link
                to="/track-order"
                className={`hover:text-red-600 transition-colors py-2.5 whitespace-nowrap shrink-0 ${
                  location.pathname === '/track-order' ? 'text-red-600 border-b-2 border-red-600' : ''
                }`}
              >
                Track Order
              </Link>
            </nav>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-200 bg-white shadow-xl px-4 py-4 space-y-4">
          <nav className="flex flex-col space-y-2.5 text-sm font-semibold text-gray-800">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-1.5 px-2 rounded-md hover:bg-gray-100 ${location.pathname === '/' ? 'text-red-600 font-bold bg-red-50' : ''}`}
            >
              Home
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-1.5 px-2 rounded-md hover:bg-gray-100 ${location.pathname === '/about' ? 'text-red-600 font-bold bg-red-50' : ''}`}
            >
              About Us
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-1.5 px-2 rounded-md hover:bg-gray-100 ${location.pathname === '/contact' ? 'text-red-600 font-bold bg-red-50' : ''}`}
            >
              Contact Us
            </Link>
            <Link
              to="/return-refund"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-1.5 px-2 rounded-md hover:bg-gray-100 ${location.pathname === '/return-refund' ? 'text-red-600 font-bold bg-red-50' : ''}`}
            >
              Return and Refund Policy
            </Link>
            <Link
              to="/track-order"
              onClick={() => setMobileMenuOpen(false)}
              className={`py-1.5 px-2 rounded-md hover:bg-gray-100 ${location.pathname === '/track-order' ? 'text-red-600 font-bold bg-red-50' : ''}`}
            >
              Track Order
            </Link>
          </nav>

          <div className="border-t border-gray-100 pt-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
              Browse Categories
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-xs text-gray-700">
              <button
                onClick={() => handleCategorySelect('all')}
                className="text-left py-1 px-2 rounded hover:bg-gray-100 font-medium text-red-600"
              >
                All Products
              </button>
              {(categories || []).slice(0, 8).map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => handleCategorySelect(cat.name)}
                  className="text-left py-1 px-2 rounded hover:bg-gray-100 truncate"
                >
                  {cat.shortName || cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-100 pt-3 flex items-center justify-end text-xs">
            <Link to={user ? '/account' : '/login'} className="text-red-600 font-bold">
              {user ? 'My Account →' : 'Account Login →'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
