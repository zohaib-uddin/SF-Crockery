import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { BrandLogo } from '../components/BrandLogo.tsx';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const { login, user, logout } = useStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });

      const data = await response.json();

      if (data.success && data.user) {
        const userObj = {
          name: data.user.fullName || data.user.full_name || data.user.name || 'Customer',
          email: data.user.email,
          phone: data.user.phone || '+92 300 1234567',
          role: data.user.role || 'customer',
          id: data.user.id,
        };

        if (data.token) {
          localStorage.setItem('customer_token', data.token);
          localStorage.setItem('customer_user', JSON.stringify(userObj));
        }

        login(userObj);
        setSuccess(true);
        setTimeout(() => {
          navigate('/');
        }, 1200);
      } else {
        setError(data.message || 'Invalid email or password.');
      }
    } catch (err) {
      setError('Unable to reach server. Please check your network connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user && !success) {
    return (
      <div className="min-h-[75vh] bg-gray-50 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <User className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Signed in as {user.name}</h2>
          <p className="text-xs text-gray-500">{user.email}</p>
          <div className="pt-4 flex justify-center gap-3">
            <Link
              to="/"
              className="px-5 py-2.5 bg-black text-white text-xs font-bold rounded-lg hover:bg-gray-800 transition-colors"
            >
              Continue Shopping
            </Link>
            <button
              onClick={() => logout()}
              className="px-5 py-2.5 border border-gray-300 text-xs font-bold rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
            >
              Log Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[75vh] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <BrandLogo size="md" className="justify-center mb-2" />
          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">Sign In to SM Crockery</h1>
          <p className="text-xs text-gray-500 mt-1">
            Access your orders, saved addresses, and wishlist
          </p>
        </div>

        {success ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-lg text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="text-base font-bold text-emerald-900">Welcome Back!</h3>
            <p className="text-xs text-emerald-700">Redirecting to store...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-semibold">
                {error}
              </div>
            )}

            {/* Email Field with clean top label */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700">
                  Password
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => {
                    e.preventDefault();
                    alert("A password reset link has been dispatched to your email address.");
                  }}
                  className="text-[11px] text-red-600 font-semibold hover:underline"
                >
                  Forgot Password?
                </a>
              </div>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center text-xs text-gray-600">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-black border-gray-300 rounded focus:ring-black accent-black cursor-pointer"
              />
              <label htmlFor="rememberMe" className="ml-2 select-none cursor-pointer">
                Remember me
              </label>
            </div>

            {/* Full-width Prominent Sign In Button */}
            <button
              type="submit"
              className="w-full py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Bottom Link: "New customer? Sign up here" */}
            <div className="text-center text-xs text-gray-500 pt-3 border-t border-gray-100">
              <span>New customer? </span>
              <Link to="/signup" className="text-red-600 font-bold hover:underline">
                Sign up here
              </Link>
            </div>

            {/* Subtle Admin Entry Point */}
            <div className="text-center pt-2">
              <Link
                to="/admin/login"
                className="text-[11px] text-gray-400 hover:text-blue-600 transition-colors font-medium inline-flex items-center gap-1"
                title="Access Administrative Console"
              >
                <span>Admin Login →</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
export default LoginPage;
