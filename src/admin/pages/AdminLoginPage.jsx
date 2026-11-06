import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiShield,
  FiArrowRight,
  FiCheckCircle,
  FiExternalLink,
} from 'react-icons/fi';
import { useAdminAuth } from '../hooks/useAdminAuth.js';

export const AdminLoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAdminAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/admin/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      toast.error('Please enter both administrative email and password.');
      return;
    }

    setIsSubmitting(true);
    const result = await login(email, password, rememberMe);
    setIsSubmitting(false);

    if (result.success) {
      toast.success('Welcome back, Administrator!');
      navigate(from, { replace: true });
    } else {
      toast.error(result.message || 'Authentication failed.');
    }
  };

  const handleFillDemoAdmin = () => {
    setEmail('admin@smcrockery.com');
    setPassword('AdminPassword123!');
    toast('Demo Admin credentials populated!', { icon: '🔑' });
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50">
      {/* Left Column: Visual Brand Hero (Desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-slate-950 overflow-hidden flex-col justify-between p-12 text-white">
        {/* Background Image with Dark Vignette Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=1600&q=85"
            alt="SM Crockery Luxury Dining"
            className="w-full h-full object-cover opacity-35 filter brightness-90 scale-105 transition-transform duration-10000 hover:scale-100"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-900/60" />
        </div>

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/40 border border-blue-400/30">
            <span className="font-serif font-black text-xl text-white tracking-wider">SM</span>
          </div>
          <div>
            <h2 className="font-serif font-bold text-xl tracking-tight text-white">SM Crockery</h2>
            <p className="text-xs uppercase tracking-widest text-blue-400 font-medium">Enterprise Suite</p>
          </div>
        </div>

        {/* Center Feature Highlights */}
        <div className="relative z-10 max-w-lg my-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider">
            <FiShield className="w-3.5 h-3.5" />
            Administrative Control Center
          </div>

          <h1 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight text-white leading-tight">
            Manage Luxury Crockery & Fine Dining Commerce with Precision.
          </h1>

          <p className="text-slate-300 text-sm leading-relaxed">
            Real-time analytics, instant inventory adjustments, automated order fulfillment, and multi-channel customer inquiries moderation.
          </p>

          <div className="pt-2 space-y-3">
            <div className="flex items-center gap-3 text-slate-300 text-xs">
              <FiCheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Full inventory & stock level control with Cloudinary media synchronization</span>
            </div>
            <div className="flex items-center gap-3 text-slate-300 text-xs">
              <FiCheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Automated customer status notifications on delivery updates</span>
            </div>
            <div className="flex items-center gap-3 text-slate-300 text-xs">
              <FiCheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Real-time revenue metrics & 30-day transactional forecasting</span>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 text-xs text-slate-400 flex items-center justify-between border-t border-slate-800/80 pt-6">
          <span>&copy; {new Date().getFullYear()} SM Crockery Pakistan. All rights reserved.</span>
          <span className="flex items-center gap-1.5 text-blue-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Core API v1.0.0 Online
          </span>
        </div>
      </div>

      {/* Right Column: Clean Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8 bg-white p-8 sm:p-10 rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-md shadow-blue-600/30">
              <span className="font-serif font-bold text-lg text-white">SM</span>
            </div>
            <div>
              <span className="font-serif font-bold text-lg text-slate-900">SM Crockery</span>
              <span className="block text-[10px] uppercase tracking-wider text-blue-600 font-semibold">Admin Panel</span>
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Admin Sign In</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your authorized administrative credentials to access the console.
            </p>
          </div>

          {/* Quick Demo Autofill Banner */}
          <div className="p-3.5 bg-blue-50/80 border border-blue-100 rounded-xl flex items-center justify-between text-xs">
            <div>
              <p className="font-semibold text-blue-900">Need quick testing credentials?</p>
              <p className="text-blue-700 text-[11px]">admin@smcrockery.com &bull; AdminPassword123!</p>
            </div>
            <button
              type="button"
              onClick={handleFillDemoAdmin}
              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-sm transition-colors shrink-0"
            >
              Autofill
            </button>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Admin Email Address
              </label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <FiMail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@smcrockery.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <FiLock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                  required
                  className="w-full pl-10 pr-10 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500"
              />
              <label htmlFor="remember-me" className="ml-2 block text-xs text-slate-600 font-medium">
                Keep administrative session active on this device
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-600/30 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <FiArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Storefront Link */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Customer account?</span>
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-600 font-medium transition-colors"
            >
              <span>Back to Storefront</span>
              <FiExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
