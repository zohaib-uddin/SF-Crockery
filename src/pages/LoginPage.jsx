import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Lock, ArrowRight, CheckCircle2, ShieldCheck, Mail, RefreshCw, X, ArrowLeft } from 'lucide-react';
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

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'reset'
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState(null);
  const [forgotSuccess, setForgotSuccess] = useState(false);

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
          phone: data.user.phone || '',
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

  // Step 1: Request Password Reset Code
  const handleRequestResetOtp = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotEmail.includes('@')) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setForgotLoading(true);
    setForgotError(null);

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          purpose: 'forgot_password',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to dispatch reset code.');
      }

      setForgotStep('reset');
    } catch (err) {
      setForgotError(err.message || 'Failed to send reset code.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 2: Submit Reset with OTP and New Password
  const handleResetPasswordWithOtp = async (e) => {
    e.preventDefault();
    if (forgotOtp.trim().length !== 6) {
      setForgotError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    if (forgotNewPassword.length < 6) {
      setForgotError('New password must be at least 6 characters long.');
      return;
    }

    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('Passwords do not match. Please verify your new password.');
      return;
    }

    setForgotLoading(true);
    setForgotError(null);

    try {
      const res = await fetch('/api/auth/reset-password-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          otp: forgotOtp.trim(),
          newPassword: forgotNewPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to reset password.');
      }

      setForgotSuccess(true);
      setEmail(forgotEmail.trim().toLowerCase());
      setTimeout(() => {
        setShowForgotModal(false);
        setForgotSuccess(false);
        setForgotStep('email');
        setForgotOtp('');
        setForgotNewPassword('');
        setForgotConfirmPassword('');
      }, 2000);
    } catch (err) {
      setForgotError(err.message || 'Failed to reset password.');
    } finally {
      setForgotLoading(false);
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
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotError(null);
                    setShowForgotModal(true);
                  }}
                  className="text-[11px] text-red-600 font-semibold hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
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
              disabled={isSubmitting}
              className="w-full py-3 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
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

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-200">
            <div className="px-6 py-4 bg-gray-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-red-500" />
                <h3 className="font-bold text-sm">Reset Your Password</h3>
              </div>
              <button
                onClick={() => setShowForgotModal(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {forgotSuccess ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="text-base font-bold text-emerald-950">Password Reset Successful!</h4>
                  <p className="text-xs text-emerald-700">
                    Your password has been securely updated. You can now log in.
                  </p>
                </div>
              ) : forgotStep === 'email' ? (
                /* Step 1: Enter email for OTP */
                <form onSubmit={handleRequestResetOtp} className="space-y-4">
                  <p className="text-xs text-gray-600">
                    Enter the email address associated with your SM Crockery account. We will send you a 6-digit verification code.
                  </p>

                  {forgotError && (
                    <div className="p-2.5 bg-red-50 text-red-600 text-xs rounded-lg border border-red-200 font-medium">
                      {forgotError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                        autoFocus
                      />
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-2.5 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <span>{forgotLoading ? 'Sending Code...' : 'Send Verification Code'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                /* Step 2: Enter OTP + New Password */
                <form onSubmit={handleResetPasswordWithOtp} className="space-y-3.5 animate-in fade-in">
                  <div className="p-2.5 bg-blue-50 border border-blue-200 text-blue-900 text-xs rounded-lg">
                    6-digit code dispatched to <strong>{forgotEmail}</strong>
                  </div>

                  {forgotError && (
                    <div className="p-2.5 bg-red-50 text-red-600 text-xs rounded-lg border border-red-200 font-medium">
                      {forgotError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      6-Digit Verification Code *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full text-center tracking-[0.3em] font-mono text-base py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      New Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      placeholder="•••••••• (min 6 characters)"
                      className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Confirm New Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={forgotConfirmPassword}
                      onChange={(e) => setForgotConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3 py-2 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full py-2.5 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <span>{forgotLoading ? 'Updating Password...' : 'Save New Password'}</span>
                  </button>

                  <div className="flex items-center justify-between text-xs pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotStep('email');
                        setForgotError(null);
                      }}
                      className="text-gray-500 hover:text-black flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRequestResetOtp}
                      disabled={forgotLoading}
                      className="text-red-600 hover:underline flex items-center gap-1 font-medium"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Resend Code</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default LoginPage;
