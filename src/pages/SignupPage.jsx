import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { BrandLogo } from '../components/BrandLogo.tsx';

export const SignupPage = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const { login } = useStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please verify your password.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          phone: '+92 300 0000000',
        }),
      });

      const data = await response.json();

      if (data.success && data.user) {
        const userObj = {
          name: data.user.fullName || data.user.full_name || formData.fullName.trim(),
          email: data.user.email,
          phone: data.user.phone || '+92 300 0000000',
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
        }, 1400);
      } else {
        setError(data.message || 'Failed to create account.');
      }
    } catch (err) {
      setError('Unable to reach server. Please check your network connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <BrandLogo size="md" className="justify-center mb-2" />
          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">Create an Account</h1>
          <p className="text-xs text-gray-500 mt-1">
            Join SM Crockery for order tracking & exclusive member discounts
          </p>
        </div>

        {success ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-lg text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="text-base font-bold text-emerald-900">Account Created!</h3>
            <p className="text-xs text-emerald-700">Welcome to SM Crockery. Redirecting...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-2.5 bg-red-50 text-red-600 text-xs rounded-lg border border-red-200 font-medium">
                {error}
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Full Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Zohaib Uddin"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="zohaib@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Full-width Sign Up Button */}
            <button
              type="submit"
              className="w-full py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99] mt-2"
            >
              <span>Sign Up</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Bottom Link: "Already have an account? Login here" */}
            <div className="text-center text-xs text-gray-500 pt-3 border-t border-gray-100">
              <span>Already have an account? </span>
              <Link to="/login" className="text-red-600 font-bold hover:underline">
                Login here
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
export default SignupPage;
