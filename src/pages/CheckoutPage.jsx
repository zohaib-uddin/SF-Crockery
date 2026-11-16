import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Truck,
  CreditCard,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
  Package,
  MapPin,
  Lock,
  Phone,
  Mail,
  RefreshCw,
  Tag,
  ArrowLeft,
  Clock,
  Sparkles,
  AlertCircle,
  Download
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';
import { formatPrice, FREE_DELIVERY_THRESHOLD, STANDARD_DELIVERY_FEE } from '../utils/formatters.ts';
import { downloadOrderInvoicePdf } from '../utils/invoiceGenerator.ts';

// Major Pakistani Cities list (empty by default on dropdown, required)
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

export const CheckoutPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart, getCartTotal, placeOrder, user, login } = useStore();

  // Check for Direct Buy (e.g. from ProductDetailsPage "Buy Now" button)
  const directBuyItem = location.state?.directBuyItem;
  const isDirectBuy = Boolean(directBuyItem);

  // Active items being purchased
  const checkoutItems = isDirectBuy && directBuyItem ? [directBuyItem] : cart;

  // Multi-step Checkout:
  // Step 1: Contact & OTP Verification (Always start on Step 1 per prompt)
  // Step 2: Shipping & Addresses
  // Step 3: Coupons & Payment
  // Step 4: Order Confirmation with 8s countdown
  const [currentStep, setCurrentStep] = useState(1);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Pakistani phone validator: 11 digits (e.g. 03001234567, 0305-7157770, +923001234567)
  // Pakistani phone validator: 11 digits (e.g. 03001234567, 0305-7157770, +923001234567)
  const validatePakistaniPhone = (phoneStr) => {
    const cleaned = (phoneStr || '').replace(/[\s\-\(\)]/g, '');
    const regex = /^((\+92)|(0092)|(0)|(92))?3[0-9]{9}$/;
    return regex.test(cleaned);
  };

  // Step 1: Contact & OTP State
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpError, setOtpError] = useState(null);
  const [otpSuccessMessage, setOtpSuccessMessage] = useState(null);
  const [isContactVerified, setIsContactVerified] = useState(Boolean(user));

  // Step 2: Shipping Address State (Empty city & province by default)
  const [shippingData, setShippingData] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    streetAddress: '',
    houseApartment: '',
    landmark: '',
    city: '',
    province: '',
    postalCode: '',
  });

  const [saveAddressToProfile, setSaveAddressToProfile] = useState(true);
  const [sameAsShipping, setSameAsShipping] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const [billingData, setBillingData] = useState({
    fullName: '',
    phone: '',
    streetAddress: '',
    houseApartment: '',
    landmark: '',
    city: '',
    province: '',
    postalCode: '',
    country: 'Pakistan',
  });
  const [shippingError, setShippingError] = useState(null);

  // Step 3: Coupons & Payment State
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState(null);

  // Step 4: 8-second auto-redirect countdown timer
  const [countdown, setCountdown] = useState(8);
  const countdownTimerRef = useRef(null);

  // Initialize from user if logged in (keep Step 1, Step 2, Step 3 phones independent)
  useEffect(() => {
    if (user) {
      setContactEmail(user.email || '');
      setContactPhone(user.phone || '');
      setIsContactVerified(true);
      setShippingData((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  // Load saved addresses for logged in user and auto-fill primary address
  useEffect(() => {
    const fetchSavedAddresses = async () => {
      const token = localStorage.getItem('customer_token');
      if (!token) return;
      try {
        const res = await fetch('/api/addresses', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setSavedAddresses(data.data);
          const primary = data.data.find((a) => a.is_default || a.isDefault) || data.data[0];
          if (primary) {
            setSelectedAddressId(primary.id);
            setShippingData((prev) => ({
              ...prev,
              fullName: primary.full_name || primary.fullName || prev.fullName,
              phone: primary.phone || prev.phone || '',
              streetAddress: primary.street_address || primary.address || '',
              houseApartment: primary.house_apartment || '',
              landmark: primary.landmark || '',
              city: primary.city || '',
              province: primary.province || '',
              postalCode: primary.postal_code || primary.postalCode || '',
            }));
          }
        }
      } catch (err) {
        console.warn('Note on loading saved addresses:', err);
      }
    };

    if (user) {
      fetchSavedAddresses();
    }
  }, [user]);

  // Countdown timer when on Confirmation step
  useEffect(() => {
    if (currentStep === 4 && confirmedOrder) {
      countdownTimerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            navigate('/dashboard');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      };
    }
  }, [currentStep, confirmedOrder, navigate]);

  // Calculations
  const subtotal = checkoutItems.reduce(
    (total, item) => total + item.product.discountedPrice * item.quantity,
    0
  );
  const shippingFee = subtotal >= FREE_DELIVERY_THRESHOLD || subtotal === 0 ? 0 : STANDARD_DELIVERY_FEE;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  // --- Step 1 Handlers (Send & Verify OTP) ---
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!contactEmail.trim() || !contactEmail.includes('@')) {
      setOtpError('Please enter a valid email address.');
      return;
    }
    if (!validatePakistaniPhone(contactPhone)) {
      setOtpError('Please enter a valid 11-digit Pakistani phone number (e.g. 03001234567 or 0305-7157770).');
      return;
    }

    setOtpSending(true);
    setOtpError(null);
    setOtpSuccessMessage(null);

    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: contactEmail.trim().toLowerCase(),
          phone: contactPhone.trim(),
          purpose: 'checkout',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to dispatch verification code.');
      }

      setIsOtpSent(true);
      setOtpSuccessMessage(`A 6-digit verification code has been dispatched to ${contactEmail.trim().toLowerCase()}.`);
    } catch (err) {
      setOtpError(err.message || 'Error sending verification code. Please try again.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otpCode.trim().length !== 6) {
      setOtpError('Please enter the complete 6-digit code sent to your email.');
      return;
    }

    setOtpVerifying(true);
    setOtpError(null);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: contactEmail.trim().toLowerCase(),
          otp: otpCode.trim(),
          purpose: 'checkout',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Invalid or expired code. Please verify or resend.');
      }

      setIsContactVerified(true);
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setOtpError(err.message || 'Verification failed.');
    } finally {
      setOtpVerifying(false);
    }
  };

  // Proceed if already logged in / verified
  const handleProceedAsLoggedIn = async () => {
    if (!contactEmail.trim() || !contactEmail.includes('@')) {
      setOtpError('Please enter a valid email address.');
      return;
    }
    if (!validatePakistaniPhone(contactPhone)) {
      setOtpError('Please enter a valid 11-digit Pakistani phone number (e.g. 03001234567 or 0305-7157770).');
      return;
    }

    // First-Time Profile Phone Rule: ONLY update account phone when currently empty/null
    if (user && (!user.phone || !String(user.phone).trim()) && contactPhone.trim()) {
      try {
        const token = localStorage.getItem('customer_token');
        if (token) {
          await fetch('/api/auth/profile', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ phone: contactPhone.trim() }),
          });
          useStore.getState().updateUserProfile({ phone: contactPhone.trim() });
        }
      } catch (_) {}
    }

    setIsContactVerified(true);
    setCurrentStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Step 2 Handlers (Shipping Submit) ---
  const handleShippingSubmit = (e) => {
    e.preventDefault();
    setShippingError(null);

    if (!shippingData.fullName.trim()) {
      setShippingError('Please enter recipient full name for delivery.');
      return;
    }
    if (!validatePakistaniPhone(shippingData.phone)) {
      setShippingError('Please enter a valid 11-digit Pakistani delivery phone number.');
      return;
    }
    if (!shippingData.streetAddress.trim()) {
      setShippingError('Please enter your street address.');
      return;
    }
    if (!shippingData.houseApartment.trim()) {
      setShippingError('Please enter your house, apartment, or floor number.');
      return;
    }
    if (!shippingData.city) {
      setShippingError('Please select your city from the Pakistani cities dropdown.');
      return;
    }
    if (!shippingData.province) {
      setShippingError('Please select your province from the dropdown.');
      return;
    }

    if (!sameAsShipping) {
      if (!billingData.fullName.trim()) {
        setShippingError('Please enter billing full name.');
        return;
      }
      if (!validatePakistaniPhone(billingData.phone)) {
        setShippingError('Please enter a valid 11-digit Pakistani billing contact phone.');
        return;
      }
      if (!billingData.streetAddress.trim()) {
        setShippingError('Please enter billing street address.');
        return;
      }
      if (!billingData.houseApartment.trim()) {
        setShippingError('Please enter billing house, apartment, or floor number.');
        return;
      }
      if (!billingData.landmark.trim()) {
        setShippingError('Please enter billing landmark / nearby area.');
        return;
      }
      if (!billingData.city) {
        setShippingError('Please select your billing city.');
        return;
      }
      if (!billingData.province) {
        setShippingError('Please select your billing province.');
        return;
      }
      if (!billingData.postalCode.trim()) {
        setShippingError('Please enter your billing postal code.');
        return;
      }
    }

    setCurrentStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Step 3 Handlers (Coupons & Order Placement) ---
  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCodeInput.trim()) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    setCouponLoading(true);
    setCouponError(null);

    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: couponCodeInput.trim().toUpperCase(),
          cartTotal: subtotal,
          subtotal,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Invalid coupon code or does not meet minimum order requirements.');
      }

      const val = data.data;
      setAppliedCoupon({
        code: val.code,
        discountPercentage: val.discount_percentage,
        discountAmount: val.discount_amount,
      });
      setCouponCodeInput('');
    } catch (err) {
      setCouponError(err.message || 'Failed to apply coupon.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  const handlePlaceOrder = async () => {
    setIsPlacingOrder(true);
    setOrderError(null);

    try {
      const combinedAddress = `${shippingData.houseApartment ? `${shippingData.houseApartment.trim()}, ` : ''}${shippingData.streetAddress.trim()}${shippingData.landmark ? ` (Near: ${shippingData.landmark.trim()})` : ''}`.trim();

      const combinedBillingAddress = sameAsShipping
        ? combinedAddress
        : `${billingData.houseApartment ? `${billingData.houseApartment.trim()}, ` : ''}${billingData.streetAddress.trim()}${billingData.landmark ? ` (Near: ${billingData.landmark.trim()})` : ''}`.trim();

      const finalShipping = {
        fullName: shippingData.fullName.trim(),
        full_name: shippingData.fullName.trim(),
        email: contactEmail.trim().toLowerCase(),
        phone: shippingData.phone.trim(),
        step2Phone: shippingData.phone.trim(),
        contactEmail: contactEmail.trim().toLowerCase(),
        contactPhone: contactPhone.trim(),
        isVerified: isContactVerified,
        streetAddress: shippingData.streetAddress.trim(),
        houseApartment: shippingData.houseApartment.trim(),
        landmark: shippingData.landmark.trim(),
        address: combinedAddress,
        city: shippingData.city,
        province: shippingData.province,
        postalCode: shippingData.postalCode.trim(),
        postal_code: shippingData.postalCode.trim(),
        country: 'Pakistan',
      };

      const finalBilling = sameAsShipping
        ? { ...finalShipping, country: 'Pakistan' }
        : {
            fullName: billingData.fullName.trim(),
            full_name: billingData.fullName.trim(),
            email: contactEmail.trim().toLowerCase(),
            phone: billingData.phone.trim(),
            streetAddress: billingData.streetAddress.trim(),
            houseApartment: billingData.houseApartment.trim(),
            landmark: billingData.landmark.trim(),
            address: combinedBillingAddress,
            city: billingData.city,
            province: billingData.province,
            postalCode: billingData.postalCode.trim(),
            postal_code: billingData.postalCode.trim(),
            country: 'Pakistan',
          };

      let activeToken = localStorage.getItem('customer_token');

      // Auto-provision guest account / link profile if not logged in
      if (!user) {
        try {
          const guestRes = await fetch('/api/auth/guest-checkout-account', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: contactEmail.trim().toLowerCase(),
              phone: contactPhone.trim() || shippingData.phone.trim(),
              fullName: shippingData.fullName.trim(),
              address: combinedAddress,
              city: shippingData.city,
              province: shippingData.province,
              postalCode: shippingData.postalCode.trim(),
            }),
          });
          const guestData = await guestRes.json();
          if (guestData.success && guestData.user && guestData.token) {
            activeToken = guestData.token;
            localStorage.setItem('customer_token', guestData.token);
            localStorage.setItem('customer_user', JSON.stringify(guestData.user));
            login(guestData.user);
          }
        } catch (guestErr) {
          console.warn('Guest account linking notice:', guestErr);
        }
      }

      // Save delivery address to profile for both logged-in users & newly provisioned guests (server deduplicates)
      if (saveAddressToProfile && activeToken) {
        try {
          await fetch('/api/addresses', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${activeToken}`,
            },
            body: JSON.stringify({
              full_name: shippingData.fullName.trim(),
              phone: shippingData.phone.trim(),
              street_address: shippingData.streetAddress.trim(),
              house_apartment: shippingData.houseApartment.trim(),
              landmark: shippingData.landmark.trim(),
              address: combinedAddress,
              city: shippingData.city,
              province: shippingData.province,
              postal_code: shippingData.postalCode.trim(),
              deduplicate: true,
            }),
          });
        } catch (addrErr) {
          console.warn('Address profile save notice:', addrErr);
        }
      }

      // Execute order creation
      const order = await placeOrder(
        finalShipping,
        paymentMethod,
        finalBilling,
        isDirectBuy && directBuyItem ? [directBuyItem] : undefined,
        discountAmount,
        appliedCoupon?.code || ''
      );

      setConfirmedOrder(order);
      setCountdown(8);
      setCurrentStep(4);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Error in handlePlaceOrder:', err);
      setOrderError(err.message || 'Failed to place order. Please review your details and try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // Step 4: Confirmation Page Screen
  if (currentStep === 4 && confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 text-center animate-in fade-in">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm ring-8 ring-emerald-50">
          <CheckCircle2 className="w-12 h-12" />
        </div>

        <span className="text-xs font-bold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          Order Successfully Placed
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 mt-3 mb-2 tracking-tight">
          Thank you for choosing SF Crockery!
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto mb-6">
          Your order has been booked with <strong>{confirmedOrder.paymentMethod}</strong>. An official invoice receipt has been dispatched to <strong>{confirmedOrder.shippingAddress?.email || contactEmail}</strong>.
        </p>

        {/* 8-Second Auto-Redirect Alert */}
        <div className="max-w-md mx-auto mb-8 p-3.5 bg-blue-50/80 border border-blue-200 rounded-xl flex items-center justify-center gap-2.5 text-xs font-semibold text-blue-900 shadow-2xs">
          <Clock className="w-4 h-4 text-blue-600 animate-pulse" />
          <span>
            Auto-redirecting to your Orders Dashboard in{' '}
            <span className="font-extrabold text-blue-700 underline text-sm">{countdown}s</span>
          </span>
        </div>

        {/* Order Details Card */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 sm:p-8 text-left mb-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Order Reference</p>
              <p className="text-lg font-mono font-extrabold text-gray-900">{confirmedOrder.id || confirmedOrder.orderNumber}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Order Date</p>
              <p className="text-sm font-semibold text-gray-900">{confirmedOrder.date || 'Today'}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 uppercase tracking-wider">Total Payable</p>
              <p className="text-lg font-bold text-gray-950">{formatPrice(confirmedOrder.total)}</p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Subtotal: {formatPrice(confirmedOrder.subtotal ?? 0)}
                {(confirmedOrder.discountAmount ?? 0) > 0 ? ` · Discount: -${formatPrice(confirmedOrder.discountAmount)}` : ''}
                {' · '}Delivery:{' '}
                <span className={(confirmedOrder.shipping ?? 0) === 0 ? 'text-emerald-700 font-bold' : 'font-semibold text-gray-800'}>
                  {(confirmedOrder.shipping ?? 0) === 0 ? 'FREE' : formatPrice(confirmedOrder.shipping)}
                </span>
              </p>
            </div>
          </div>

          {/* Item List Preview */}
          <div className="space-y-2 border-b border-gray-200 pb-4">
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
              Purchased Products ({confirmedOrder.items?.length || checkoutItems.length})
            </h4>
            <div className="divide-y divide-gray-200 max-h-48 overflow-y-auto pr-1">
              {(confirmedOrder.items || checkoutItems).map((it, idx) => (
                <div key={idx} className="py-2.5 first:pt-0 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <img
                      src={it.product?.imageUrl || it.product?.image || '/src/assets/images/crockery_ceramic_dinner_set_1793533081090.jpg'}
                      alt={it.product?.title || it.product?.name}
                      className="w-10 h-10 object-cover rounded border border-gray-200 shrink-0"
                    />
                    <div>
                      <p className="font-semibold text-gray-900">{it.product?.title || it.product?.name}</p>
                      <p className="text-[11px] text-gray-500">Qty: {it.quantity} × {formatPrice(it.product?.discountedPrice || it.product?.price)}</p>
                    </div>
                  </div>
                  <span className="font-bold text-gray-900">
                    {formatPrice((it.product?.discountedPrice || it.product?.price) * it.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Addresses and Courier Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-600">
            <div>
              <h4 className="font-bold text-gray-900 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-red-600" />
                <span>Shipping Address</span>
              </h4>
              <p className="font-semibold text-gray-900">{confirmedOrder.shippingAddress?.fullName}</p>
              <p>{confirmedOrder.shippingAddress?.address}</p>
              <p>
                {confirmedOrder.shippingAddress?.city}, {confirmedOrder.shippingAddress?.province}{' '}
                {confirmedOrder.shippingAddress?.postalCode}
              </p>
              <p className="mt-1 font-medium text-gray-800">Phone: {confirmedOrder.shippingAddress?.phone}</p>
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-1">Billing Address</h4>
              {confirmedOrder.billingAddress ? (
                <>
                  <p className="font-semibold text-gray-900">{confirmedOrder.billingAddress.fullName}</p>
                  <p>{confirmedOrder.billingAddress.address}</p>
                  <p>
                    {confirmedOrder.billingAddress.city}, {confirmedOrder.billingAddress.province}{' '}
                    {confirmedOrder.billingAddress.postalCode}
                  </p>
                  <p className="mt-1 font-medium text-gray-800">Phone: {confirmedOrder.billingAddress.phone}</p>
                </>
              ) : (
                <p className="text-gray-500 italic">Same as shipping address</p>
              )}
            </div>

            <div>
              <h4 className="font-bold text-gray-900 mb-1 flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-gray-800" />
                <span>Delivery & Courier</span>
              </h4>
              <p className="font-medium text-gray-900">2 – 4 Working Days via TCS / Trax</p>
              <p className="text-[11px] text-gray-500 mt-1">Safely reinforced with multi-layer bubble wrap.</p>
              <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                Payment: {confirmedOrder.paymentMethod}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => downloadOrderInvoicePdf(confirmedOrder)}
            className="w-full sm:w-auto px-7 py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF Invoice</span>
          </button>
          <Link
            to="/dashboard"
            className="w-full sm:w-auto px-7 py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-lg transition-colors shadow-sm text-center"
          >
            Track in My Orders Now
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto px-7 py-3 border border-gray-300 hover:bg-gray-50 text-gray-800 text-xs font-bold rounded-lg transition-colors text-center"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  // If checkout has no items and not on confirmation
  if (checkoutItems.length === 0 && currentStep !== 4) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
          <Package className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Your Cart is Empty</h2>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Add some beautiful dining sets, glassware, or cutlery before proceeding to checkout.
        </p>
        <Link
          to="/"
          className="inline-block mt-2 px-6 py-2.5 bg-black text-white text-xs font-bold uppercase tracking-wider rounded-md hover:bg-gray-800 transition-colors"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Direct Buy Alert Banner */}
      {isDirectBuy && (
        <div className="max-w-4xl mx-auto mb-6 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Direct Express Checkout:</strong> You are checking out directly with{' '}
              <strong>{directBuyItem.product.title || directBuyItem.product.name}</strong>. Your cart drawer remains untouched.
            </span>
          </div>
        </div>
      )}

      {/* 1. Step Indicator Bar: 1 Contact -> 2 Shipping -> 3 Payment */}
      <div className="max-w-2xl mx-auto mb-10">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
          {/* Step 1: Contact */}
          <div className={`flex items-center gap-1.5 ${currentStep >= 1 ? 'text-black' : 'text-gray-400'}`}>
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                currentStep === 1
                  ? 'bg-red-600 text-white shadow-2xs'
                  : currentStep > 1
                  ? 'bg-black text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              1
            </span>
            <span className={currentStep === 1 ? 'text-red-600 font-extrabold' : ''}>Contact</span>
          </div>

          <div className={`flex-1 h-0.5 mx-2 ${currentStep >= 2 ? 'bg-black' : 'bg-gray-200'}`} />

          {/* Step 2: Shipping */}
          <div className={`flex items-center gap-1.5 ${currentStep >= 2 ? 'text-black' : 'text-gray-400'}`}>
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                currentStep === 2
                  ? 'bg-red-600 text-white shadow-2xs'
                  : currentStep > 2
                  ? 'bg-black text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              2
            </span>
            <span className={currentStep === 2 ? 'text-red-600 font-extrabold' : ''}>Shipping</span>
          </div>

          <div className={`flex-1 h-0.5 mx-2 ${currentStep >= 3 ? 'bg-black' : 'bg-gray-200'}`} />

          {/* Step 3: Payment */}
          <div className={`flex items-center gap-1.5 ${currentStep >= 3 ? 'text-black' : 'text-gray-400'}`}>
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                currentStep === 3
                  ? 'bg-red-600 text-white shadow-2xs'
                  : currentStep > 3
                  ? 'bg-black text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              3
            </span>
            <span className={currentStep === 3 ? 'text-red-600 font-extrabold' : ''}>Payment</span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Checkout Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column (Forms): Step 1 Contact, Step 2 Shipping, Step 3 Payment */}
        <div className="lg:col-span-7 space-y-6">
          {/* ================= STEP 1: CONTACT VERIFICATION ================= */}
          {currentStep === 1 && (
            <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-950 uppercase tracking-wide mb-1 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-gray-900" />
                  <span>Customer Contact Verification</span>
                </h2>
                <p className="text-xs text-gray-500">
                  Enter your email address and WhatsApp contact for parcel dispatch notifications and OTP verification.
                </p>
              </div>

              {user && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-emerald-900">Signed in as {user.name}</p>
                    <p className="text-[11px] text-emerald-700">{user.email} · {user.phone || 'Verified Account'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleProceedAsLoggedIn}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-2xs transition"
                  >
                    Continue to Shipping →
                  </button>
                </div>
              )}

              {otpError && (
                <div className="p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium">
                  {otpError}
                </div>
              )}

              {otpSuccessMessage && (
                <div className="p-3 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg text-xs font-medium">
                  {otpSuccessMessage}
                </div>
              )}

              {!isOtpSent ? (
                /* Contact Inputs Form */
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Email Address *
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="customer@example.com"
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      />
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[11px] text-gray-400 mt-0.5">We will dispatch order invoices and a 6-digit code here.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Phone Number (WhatsApp) *
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="0305-7157770"
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                      />
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    </div>
                    <p className="text-[11px] text-gray-400 mt-0.5">Required for courier delivery coordination.</p>
                  </div>

                  <button
                    type="submit"
                    disabled={otpSending}
                    className="w-full py-3 bg-black hover:bg-gray-800 disabled:bg-gray-400 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99]"
                  >
                    <span>{otpSending ? 'Sending 6-Digit Code...' : 'Send Verification OTP'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                /* 6-Digit OTP Code Verification Form */
                <form onSubmit={handleVerifyOtp} className="space-y-4 animate-in fade-in">
                  <div className="p-3.5 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-gray-900">Verifying: {contactEmail}</p>
                      <p className="text-[11px] text-gray-500">Phone: {contactPhone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsOtpSent(false);
                        setOtpCode('');
                        setOtpError(null);
                      }}
                      className="text-xs text-red-600 hover:underline font-semibold"
                    >
                      Change Details
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1 text-center">
                      Enter 6-Digit Code Received via Email *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      className="w-full text-center tracking-[0.4em] font-mono text-xl py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black font-extrabold"
                      autoFocus
                    />
                    <p className="text-[11px] text-gray-400 mt-1 text-center">
                      Code valid for 15 minutes. Check spam/junk folder if not received.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={otpVerifying || otpCode.length !== 6}
                    className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99]"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{otpVerifying ? 'Verifying...' : 'Verify & Continue to Shipping'}</span>
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => handleSendOtp()}
                      disabled={otpSending}
                      className="text-xs text-gray-600 hover:text-black font-semibold inline-flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${otpSending ? 'animate-spin' : ''}`} />
                      <span>Didn't receive code? Resend OTP</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ================= STEP 2: SHIPPING ADDRESSES ================= */}
          {currentStep === 2 && (
            <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-950 uppercase tracking-wide mb-1 flex items-center gap-2">
                    <Truck className="w-5 h-5 text-gray-900" />
                    <span>Shipping Address</span>
                  </h2>
                  <p className="text-xs text-gray-500">
                    Enter where you would like your crockery parcel safely delivered.
                  </p>
                </div>
                {!user && (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-xs text-gray-500 hover:text-black font-semibold"
                  >
                    Edit Contact
                  </button>
                )}
              </div>

              {/* Saved Addresses Section for Logged In User */}
              {user && savedAddresses.length > 0 && (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-red-600" />
                      <span>Select Saved Delivery Address</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId('new');
                        setShippingData((prev) => ({
                          ...prev,
                          streetAddress: '',
                          houseApartment: '',
                          landmark: '',
                          city: '',
                          province: '',
                          postalCode: '',
                        }));
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      + Enter New Address
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {savedAddresses.map((addr) => {
                      const isSelected = selectedAddressId === addr.id;
                      return (
                        <div
                          key={addr.id}
                          onClick={() => {
                            setSelectedAddressId(addr.id);
                            setShippingData((prev) => ({
                              ...prev,
                              fullName: addr.full_name || addr.fullName || prev.fullName,
                              phone: addr.phone || prev.phone || '',
                              streetAddress: addr.street_address || addr.address || '',
                              houseApartment: addr.house_apartment || '',
                              landmark: addr.landmark || '',
                              city: addr.city || '',
                              province: addr.province || '',
                              postalCode: addr.postal_code || addr.postalCode || '',
                            }));
                          }}
                          className={`p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                            isSelected
                              ? 'border-black bg-white ring-2 ring-black shadow-2xs'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold text-gray-900 mb-1">
                            <span className="truncate">{addr.full_name || addr.fullName || user.name}</span>
                            {(addr.is_default || addr.isDefault) && (
                              <span className="text-[10px] bg-red-50 text-red-700 px-1.5 py-0.5 rounded font-bold">
                                Primary
                              </span>
                            )}
                          </div>
                          <p className="text-gray-600 line-clamp-2">
                            {addr.house_apartment ? `${addr.house_apartment}, ` : ''}
                            {addr.street_address || addr.address}
                            {addr.landmark ? ` (${addr.landmark})` : ''}
                          </p>
                          <p className="text-gray-500 text-[11px] mt-0.5 font-medium">
                            {addr.city}, {addr.province} {addr.postal_code || addr.postalCode}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <form onSubmit={handleShippingSubmit} className="space-y-4">
                {shippingError && (
                  <div className="p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{shippingError}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={shippingData.fullName}
                      onChange={(e) => setShippingData({ ...shippingData, fullName: e.target.value })}
                      placeholder="e.g. Zohaib Uddin"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Phone (WhatsApp) *</label>
                    <input
                      type="tel"
                      required
                      value={shippingData.phone}
                      onChange={(e) => setShippingData({ ...shippingData, phone: e.target.value })}
                      placeholder="0305-7157770"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    />
                  </div>
                </div>

                {/* Street Address */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Street Address *</label>
                  <input
                    type="text"
                    required
                    value={shippingData.streetAddress}
                    onChange={(e) => setShippingData({ ...shippingData, streetAddress: e.target.value })}
                    placeholder="e.g. Main Shahrah-e-Faisal / Sector 5"
                    className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* House / Apartment # */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">House / Apartment / Floor # *</label>
                    <input
                      type="text"
                      required
                      value={shippingData.houseApartment}
                      onChange={(e) => setShippingData({ ...shippingData, houseApartment: e.target.value })}
                      placeholder="e.g. House # 42-B, 2nd Floor"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    />
                  </div>

                  {/* Landmark (Optional) */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Landmark / Nearby Area <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={shippingData.landmark}
                      onChange={(e) => setShippingData({ ...shippingData, landmark: e.target.value })}
                      placeholder="e.g. Near Imtiaz Super Market"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Pakistani City Dropdown (Empty by default, required) */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">City *</label>
                    <select
                      required
                      value={shippingData.city}
                      onChange={(e) => setShippingData({ ...shippingData, city: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    >
                      <option value="">Select City *</option>
                      {PAKISTANI_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Pakistani Province */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Province *</label>
                    <select
                      required
                      value={shippingData.province}
                      onChange={(e) => setShippingData({ ...shippingData, province: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    >
                      <option value="">Select Province *</option>
                      {PAKISTANI_PROVINCES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Postal Code (Optional, empty by default) */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Postal Code <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={shippingData.postalCode}
                      onChange={(e) => setShippingData({ ...shippingData, postalCode: e.target.value })}
                      placeholder="e.g. 75700"
                      className="w-full px-3.5 py-2.5 text-xs border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black bg-white"
                    />
                  </div>
                </div>

                {/* Save address to profile checkbox */}
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={saveAddressToProfile}
                      onChange={(e) => setSaveAddressToProfile(e.target.checked)}
                      className="w-4 h-4 text-black rounded accent-black cursor-pointer"
                    />
                    <span className="text-xs text-gray-700 font-medium">
                      Save this delivery address to my account profile for faster checkout next time
                    </span>
                  </label>
                </div>

                {/* Billing Address Toggle & Form */}
                <div className="pt-4 border-t border-gray-100 space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={sameAsShipping}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setSameAsShipping(checked);
                        if (!checked) {
                          setBillingData({
                            fullName: '',
                            phone: '',
                            streetAddress: '',
                            houseApartment: '',
                            landmark: '',
                            city: '',
                            province: '',
                            postalCode: '',
                            country: 'Pakistan',
                          });
                        }
                      }}
                      className="w-4 h-4 text-black rounded accent-black cursor-pointer"
                    />
                    <span className="text-xs font-bold text-gray-800">
                      Billing Address is same as Shipping Address
                    </span>
                  </label>

                  {!sameAsShipping && (
                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3 animate-in fade-in">
                      <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                        <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                          Billing Address (for Receipt & Verification)
                        </h3>
                        <span className="text-[10px] text-gray-500">Separate Address</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">Billing Full Name *</label>
                          <input
                            type="text"
                            required={!sameAsShipping}
                            value={billingData.fullName}
                            onChange={(e) => setBillingData({ ...billingData, fullName: e.target.value })}
                            placeholder="Full name for billing"
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">Billing Contact Phone *</label>
                          <input
                            type="tel"
                            required={!sameAsShipping}
                            value={billingData.phone}
                            onChange={(e) => setBillingData({ ...billingData, phone: e.target.value })}
                            placeholder="0300-1234567"
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-gray-700 mb-1">Billing Street Address *</label>
                        <input
                          type="text"
                          required={!sameAsShipping}
                          value={billingData.streetAddress}
                          onChange={(e) => setBillingData({ ...billingData, streetAddress: e.target.value })}
                          placeholder="Street / Sector"
                          className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">House / Apt # *</label>
                          <input
                            type="text"
                            required={!sameAsShipping}
                            value={billingData.houseApartment}
                            onChange={(e) => setBillingData({ ...billingData, houseApartment: e.target.value })}
                            placeholder="House # / Floor"
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">Landmark / Nearby Area *</label>
                          <input
                            type="text"
                            required={!sameAsShipping}
                            value={billingData.landmark}
                            onChange={(e) => setBillingData({ ...billingData, landmark: e.target.value })}
                            placeholder="e.g. Near Imtiaz Super Market"
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">City *</label>
                          <select
                            required={!sameAsShipping}
                            value={billingData.city}
                            onChange={(e) => setBillingData({ ...billingData, city: e.target.value })}
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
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
                            required={!sameAsShipping}
                            value={billingData.province}
                            onChange={(e) => setBillingData({ ...billingData, province: e.target.value })}
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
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
                          <label className="block text-[11px] font-semibold text-gray-700 mb-1">Postal Code *</label>
                          <input
                            type="text"
                            required={!sameAsShipping}
                            value={billingData.postalCode}
                            onChange={(e) => setBillingData({ ...billingData, postalCode: e.target.value })}
                            placeholder="e.g. 75700"
                            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Continue to Payment button */}
                <div className="pt-4 flex items-center justify-between gap-3">
                  {!user && (
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="px-4 py-2.5 border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Contact</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-black hover:bg-gray-800 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99]"
                  >
                    <span>Continue to Payment & Coupons</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ================= STEP 3: PAYMENT & COUPONS ================= */}
          {currentStep === 3 && (
            <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="text-xs font-bold text-gray-500 hover:text-black mb-3 inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Shipping Address</span>
                </button>
                <h2 className="text-lg font-bold text-gray-950 uppercase tracking-wide mb-1 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-gray-900" />
                  <span>Payment Method & Discounts</span>
                </h2>
                <p className="text-xs text-gray-500">
                  Select payment method and apply discount vouchers.
                </p>
              </div>

              {/* Coupon / Voucher Section */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-900 uppercase tracking-wider">
                  <Tag className="w-4 h-4 text-red-600" />
                  <span>Apply Discount Coupon</span>
                </div>

                {appliedCoupon ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Coupon '{appliedCoupon.code}' Applied!</span>
                      </p>
                      <p className="text-[11px] text-emerald-700">
                        {appliedCoupon.discountPercentage}% discount saving {formatPrice(appliedCoupon.discountAmount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-xs text-red-600 font-bold hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponCodeInput}
                      onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                      placeholder="e.g. WELCOME10 or ROYAL15"
                      className="flex-1 px-3.5 py-2 text-xs border border-gray-300 rounded-lg bg-white uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-black font-semibold"
                    />
                    <button
                      type="submit"
                      disabled={couponLoading || !couponCodeInput.trim()}
                      className="px-5 py-2 bg-black hover:bg-gray-800 disabled:bg-gray-300 text-white text-xs font-bold uppercase rounded-lg shadow-2xs transition"
                    >
                      {couponLoading ? 'Checking...' : 'Apply'}
                    </button>
                  </form>
                )}

                {couponError && (
                  <p className="text-xs text-red-600 font-medium">{couponError}</p>
                )}
              </div>

              {/* Payment Radio Options */}
              <div className="space-y-3">
                {/* Cash on Delivery (Default Selected) */}
                <label
                  className={`block border rounded-xl p-4 cursor-pointer transition-all ${
                    paymentMethod === 'Cash on Delivery'
                      ? 'border-black bg-gray-50/70 ring-1 ring-black'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'Cash on Delivery'}
                        onChange={() => setPaymentMethod('Cash on Delivery')}
                        className="w-4 h-4 text-black accent-black focus:ring-black cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-gray-900 block">Cash on Delivery (COD)</span>
                        <span className="text-[11px] text-gray-500">Pay cash directly to the courier upon delivery at your doorstep</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Recommended
                    </span>
                  </div>
                </label>

                {/* Online Payment (Disabled with Coming Soon badge) */}
                <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/50 opacity-60 cursor-not-allowed">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <input type="radio" name="paymentMethod" disabled className="w-4 h-4 text-gray-300" />
                      <div>
                        <span className="text-xs font-bold text-gray-700 block">Credit / Debit Card & 1Link</span>
                        <span className="text-[11px] text-gray-400">Visa, Mastercard, PayPak, EasyPaisa, JazzCash</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-gray-500 bg-gray-200 px-2 py-0.5 rounded uppercase tracking-wider">
                      Coming Soon
                    </span>
                  </div>
                </div>
              </div>

              {/* Security & Transit Warranty Notice */}
              <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-lg flex items-center gap-2.5 text-xs text-blue-900">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                <span>
                  100% Risk-Free: Inspect the parcel exterior with the courier. 7-Day transit breakage warranty included.
                </span>
              </div>

              {orderError && (
                <div className="p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{orderError}</span>
                </div>
              )}

              {/* Place Order Button with Total */}
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={isPlacingOrder}
                className="w-full py-3.5 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-lg flex items-center justify-center gap-2 shadow-md transition cursor-pointer active:scale-[0.99]"
              >
                <span>{isPlacingOrder ? 'Confirming Order...' : `Place Order · ${formatPrice(totalAmount)}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Cart Summary Sidebar */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 shadow-sm sticky top-24 space-y-5">
            <h3 className="text-sm font-bold text-gray-950 uppercase tracking-wider border-b border-gray-100 pb-3 flex items-center justify-between">
              <span>Order Summary</span>
              <span className="text-xs font-semibold text-gray-500">
                {checkoutItems.length} item{checkoutItems.length === 1 ? '' : 's'}
              </span>
            </h3>

            {/* Itemized List */}
            <div className="space-y-3 max-h-60 overflow-y-auto pr-1 divide-y divide-gray-100">
              {checkoutItems.map((item) => (
                <div key={item.product.id} className="pt-3 first:pt-0 flex items-center gap-3">
                  <div className="relative w-12 h-12 bg-gray-50 rounded border border-gray-200 shrink-0 overflow-hidden">
                    <img
                      src={item.product.imageUrl || item.product.image}
                      alt={item.product.title || item.product.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute -top-1 -right-1 bg-black text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold text-gray-900 truncate">
                      {item.product.title || item.product.name}
                    </h4>
                    <p className="text-[11px] text-gray-400">{item.product.category}</p>
                  </div>
                  <span className="text-xs font-bold text-gray-950 tabular-nums">
                    {formatPrice(item.product.discountedPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-2 text-xs text-gray-600 border-t border-gray-100 pt-4">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900 tabular-nums">{formatPrice(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">-{formatPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span>Shipping Cost</span>
                <span className="font-semibold text-gray-900">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-700 font-bold uppercase">FREE</span>
                  ) : (
                    formatPrice(shippingFee)
                  )}
                </span>
              </div>

              {shippingFee > 0 && (
                <p className="text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded">
                  Tip: Add {formatPrice(FREE_DELIVERY_THRESHOLD - subtotal)} more for Free Shipping!
                </p>
              )}

              <div className="flex justify-between items-baseline text-sm font-bold text-gray-950 pt-2 border-t border-gray-200">
                <span>Total Amount</span>
                <span className="text-base text-gray-950 tabular-nums">{formatPrice(totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default CheckoutPage;
