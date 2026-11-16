import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, ArrowRight, CheckCircle2, ShieldCheck, RefreshCw, ArrowLeft } from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { BrandLogo } from '../components/BrandLogo.tsx';

export const SignupPage = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [otpCode, setOtpCode] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [error, setError] = useState(null);
  const [infoMessage, setInfoMessage] = useState(null);

  const { login } = useStore();
  const navigate = useNavigate();

  // Step 1: Initial Form Submit -> Validate & Request OTP
  const handleInitiateSignup = async (e) => {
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
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      const normalizedEmail = formData.email.trim().toLowerCase();
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalizedEmail,
          phone: formData.phone.trim(),
          purpose: 'register',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to dispatch verification code.');
      }

      setStep('otp');
      setInfoMessage(`We've dispatched a 6-digit verification code to ${normalizedEmail}.`);
    } catch (err) {
      setError(err.message || 'Unable to connect to verification service.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    setResendingOtp(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          purpose: 'register',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to resend code.');
      }
      setInfoMessage('A fresh 6-digit verification code has been dispatched.');
    } catch (err) {
      setError(err.message || 'Failed to resend OTP.');
    } finally {
      setResendingOtp(false);
    }
  };

  // Step 2: Verify OTP & Register
  const handleVerifyAndRegister = async (e) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit code sent to your email.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const normalizedEmail = formData.email.trim().toLowerCase();

      // 1. Verify OTP
      const verifyRes = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalizedEmail,
          otp: otpCode.trim(),
          purpose: 'register',
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.success) {
        throw new Error(verifyData.message || 'Invalid or expired verification code.');
      }

      // 2. Perform Account Registration
      const registerRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          email: normalizedEmail,
          password: formData.password,
          phone: formData.phone.trim() || '',
        }),
      });

      const regData = await registerRes.json();

      if (regData.success && regData.user) {
        const userObj = {
          name: regData.user.fullName || regData.user.full_name || formData.fullName.trim(),
          email: regData.user.email,
          phone: regData.user.phone || formData.phone.trim() || '',
          role: regData.user.role || 'customer',
          id: regData.user.id,
        };

        if (regData.token) {
          localStorage.setItem('customer_token', regData.token);
          localStorage.setItem('customer_user', JSON.stringify(userObj));
        }

        login(userObj);
        setSuccess(true);
        setTimeout(() => {
          navigate('/');
        }, 1400);
      } else {
        setError(regData.message || 'Failed to create account.');
      }
    } catch (err) {
      setError(err.message || 'Registration verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <BrandLogo size="md" className="justify-center mb-2" />
          <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">
            {step === 'otp' ? 'Verify Your Account' : 'Create an Account'}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {step === 'otp'
              ? 'Security verification code to validate your email'
              : 'Join SM Crockery for order tracking & exclusive member discounts'}
          </p>
        </div>

        {success ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-lg text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h3 className="text-base font-bold text-emerald-900">Account Verified & Created!</h3>
            <p className="text-xs text-emerald-700">Welcome to SM Crockery. Redirecting...</p>
          </div>
        ) : step === 'otp' ? (
          /* Step 2: OTP Verification Form */
          <form onSubmit={handleVerifyAndRegister} className="space-y-4 animate-in fade-in">
            {infoMessage && (
              <div className="p-3 bg-blue-50 text-blue-800 text-xs rounded-lg border border-blue-200">
                {infoMessage}
              </div>
            )}

            {error && (
              <div className="p-2.5 bg-red-50 text-red-600 text-xs rounded-lg border border-red-200 font-medium">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Enter 6-Digit Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full text-center tracking-[0.4em] font-mono text-lg py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                  autoFocus
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1 text-center">
                Code expires in 15 minutes
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? 'Verifying...' : 'Verify & Complete Sign Up'}</span>
            </button>

            <div className="flex items-center justify-between text-xs pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setError(null);
                }}
                className="text-gray-600 hover:text-black flex items-center gap-1 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Edit Details</span>
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendingOtp}
                className="text-red-600 hover:underline flex items-center gap-1 font-semibold disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${resendingOtp ? 'animate-spin' : ''}`} />
                <span>Resend Code</span>
              </button>
            </div>
          </form>
        ) : (
          /* Step 1: Registration Form */
          <form onSubmit={handleInitiateSignup} className="space-y-4">
            {error && (
              <div className="p-2.5 bg-red-50 text-red-600 text-xs rounded-lg border border-red-200 font-medium">
                {error}
              </div>
            )}

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Full Name *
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
                Email Address *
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

            {/* Contact Phone (Optional) */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Phone Number <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. 0305-7157770"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                />
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Password *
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
                Confirm Password *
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
              disabled={isSubmitting}
              className="w-full py-3 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99] mt-2"
            >
              <span>{isSubmitting ? 'Sending Verification Code...' : 'Continue to Verify Email'}</span>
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
