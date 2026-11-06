import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  FiSettings,
  FiSliders,
  FiTruck,
  FiCreditCard,
  FiSave,
  FiCheckCircle,
  FiDollarSign,
  FiMail,
  FiPhone,
  FiMapPin,
  FiInfo,
  FiShield,
  FiLock,
  FiPackage,
} from 'react-icons/fi';

const DEFAULT_SETTINGS = {
  general: {
    storeName: 'SM Crockery',
    storeTagline: 'Luxury Dinner Sets, Fine Bone China & Premium Porcelain',
    contactEmail: 'support@smcrockery.com',
    contactPhone: '+92 300 8291440',
    currencySymbol: 'PKR',
    currencyPrefix: '₨',
    storeAddress: 'Suite 402, Crockery Plaza, Clifton Block 5, Karachi, Pakistan',
  },
  shipping: {
    defaultShippingCost: 250,
    freeShippingThreshold: 5000,
    estimatedDeliveryDays: '3 to 5 business days',
    supportedCities:
      'Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta, Sialkot, Gujranwala, Hyderabad, Abbottabad',
    expressDeliveryAvailable: true,
    expressDeliveryCost: 500,
  },
  payment: {
    codEnabled: true,
    bankTransferEnabled: true,
    bankDetails: 'Meezan Bank Limited • Account: 010203040506 • Title: SM Crockery Private Ltd',
    onlinePaymentEnabled: false,
    onlinePaymentProvider: 'Coming Soon (Integration with Stripe & JazzCash / EasyPaisa)',
  },
};

export const SettingsPage = () => {
  const [activeTab, setActiveTab] = useState('general'); // 'general', 'shipping', 'payment'
  const [saving, setSaving] = useState(false);

  // Load stored settings or defaults
  const getInitialSettings = () => {
    try {
      const stored = localStorage.getItem('sm_admin_settings');
      if (stored) return JSON.parse(stored);
    } catch (e) {
      console.warn('Could not read stored settings, using defaults');
    }
    return DEFAULT_SETTINGS;
  };

  const [settings, setSettings] = useState(getInitialSettings);

  // Tab 1 Form (General)
  const {
    register: registerGeneral,
    handleSubmit: handleGeneralSubmit,
    formState: { errors: generalErrors },
  } = useForm({
    defaultValues: settings.general,
  });

  // Tab 2 Form (Shipping)
  const {
    register: registerShipping,
    handleSubmit: handleShippingSubmit,
    formState: { errors: shippingErrors },
  } = useForm({
    defaultValues: settings.shipping,
  });

  // Tab 3 Form (Payment)
  const {
    register: registerPayment,
    handleSubmit: handlePaymentSubmit,
    watch: watchPayment,
  } = useForm({
    defaultValues: settings.payment,
  });

  const onSaveGeneral = async (data) => {
    setSaving(true);
    try {
      const updated = { ...settings, general: data };
      setSettings(updated);
      localStorage.setItem('sm_admin_settings', JSON.stringify(updated));
      toast.success('General store configuration saved successfully!');
    } catch (e) {
      toast.error('Failed to save general settings.');
    } finally {
      setSaving(false);
    }
  };

  const onSaveShipping = async (data) => {
    setSaving(true);
    try {
      const updated = {
        ...settings,
        shipping: {
          ...data,
          defaultShippingCost: Number(data.defaultShippingCost),
          freeShippingThreshold: Number(data.freeShippingThreshold),
          expressDeliveryCost: Number(data.expressDeliveryCost),
        },
      };
      setSettings(updated);
      localStorage.setItem('sm_admin_settings', JSON.stringify(updated));
      toast.success('Shipping rules & logistics updated successfully!');
    } catch (e) {
      toast.error('Failed to save shipping settings.');
    } finally {
      setSaving(false);
    }
  };

  const onSavePayment = async (data) => {
    setSaving(true);
    try {
      const updated = { ...settings, payment: data };
      setSettings(updated);
      localStorage.setItem('sm_admin_settings', JSON.stringify(updated));
      toast.success('Payment channels configuration saved successfully!');
    } catch (e) {
      toast.error('Failed to save payment settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          <FiSettings className="w-6 h-6 text-slate-700" />
          Store & System Configuration
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure business details, shipping rates, free delivery thresholds, and payment gateways.
        </p>
      </div>

      {/* Main Settings Grid: Navigation on Left, Form Content on Right */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Navigation Tabs (Vertical on desktop, horizontal on mobile) */}
        <div className="md:col-span-3 bg-white rounded-xl border border-slate-200 p-2 shadow-sm space-y-1">
          <button
            onClick={() => setActiveTab('general')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeTab === 'general'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FiSliders className="w-4 h-4 flex-shrink-0" />
            <span>General Store Info</span>
          </button>

          <button
            onClick={() => setActiveTab('shipping')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeTab === 'shipping'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FiTruck className="w-4 h-4 flex-shrink-0" />
            <span>Shipping & Logistics</span>
          </button>

          <button
            onClick={() => setActiveTab('payment')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeTab === 'payment'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FiCreditCard className="w-4 h-4 flex-shrink-0" />
            <span>Payment Gateways</span>
          </button>
        </div>

        {/* Tab Content Panel on Right */}
        <div className="md:col-span-9 space-y-6">
          {/* TAB 1: GENERAL SETTINGS */}
          {activeTab === 'general' && (
            <form
              onSubmit={handleGeneralSubmit(onSaveGeneral)}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6"
            >
              <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">General Store Information</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Brand identity, public contact lines, and store currency.
                  </p>
                </div>
                <span className="px-2.5 py-1 text-xs font-semibold bg-blue-50 text-blue-700 rounded-md">
                  Active Store
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Store Brand Name
                  </label>
                  <input
                    type="text"
                    {...registerGeneral('storeName', { required: 'Store name is required' })}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
                  />
                  {generalErrors.storeName && (
                    <p className="text-xs text-rose-500 mt-1">{generalErrors.storeName.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Store Tagline
                  </label>
                  <input
                    type="text"
                    {...registerGeneral('storeTagline')}
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Official Support Email
                  </label>
                  <div className="relative">
                    <FiMail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      {...registerGeneral('contactEmail', { required: 'Email is required' })}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Customer Care Phone / WhatsApp
                  </label>
                  <div className="relative">
                    <FiPhone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      {...registerGeneral('contactPhone', { required: 'Phone is required' })}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Currency Symbol
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      {...registerGeneral('currencySymbol')}
                      className="w-24 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono font-bold"
                    />
                    <input
                      type="text"
                      {...registerGeneral('currencyPrefix')}
                      className="w-20 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono font-bold text-center"
                    />
                    <span className="text-xs text-slate-400">Default: PKR / ₨</span>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Flagship Boutique / Warehouse Address
                  </label>
                  <textarea
                    rows={2}
                    {...registerGeneral('storeAddress')}
                    className="w-full p-3 border border-slate-200 rounded-lg text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-800"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-bold shadow-sm transition disabled:opacity-50"
                >
                  <FiSave className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save General Settings'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: SHIPPING & LOGISTICS */}
          {activeTab === 'shipping' && (
            <form
              onSubmit={handleShippingSubmit(onSaveShipping)}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-bold text-slate-900">Shipping Rates & Nationwide Delivery</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set base shipping charges, free shipping thresholds, and supported delivery cities.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Standard Shipping Fee (PKR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                      ₨
                    </span>
                    <input
                      type="number"
                      min="0"
                      {...registerShipping('defaultShippingCost', {
                        required: 'Shipping cost required',
                        valueAsNumber: true,
                      })}
                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-800"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Applied on carts under the free shipping minimum.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Free Shipping Threshold (PKR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                      ₨
                    </span>
                    <input
                      type="number"
                      min="0"
                      {...registerShipping('freeShippingThreshold', {
                        required: 'Threshold required',
                        valueAsNumber: true,
                      })}
                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-800"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Orders with subtotal at or above this amount qualify for free shipping.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Estimated Delivery Timeframe
                  </label>
                  <input
                    type="text"
                    {...registerShipping('estimatedDeliveryDays')}
                    placeholder="e.g. 3 to 5 business days"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Express Shipping Fee (PKR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                      ₨
                    </span>
                    <input
                      type="number"
                      min="0"
                      {...registerShipping('expressDeliveryCost', { valueAsNumber: true })}
                      className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-slate-800"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                    Supported Delivery Cities (Comma Separated)
                  </label>
                  <textarea
                    rows={3}
                    {...registerShipping('supportedCities')}
                    className="w-full p-3 border border-slate-200 rounded-lg text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-800 font-mono text-xs"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Couriers service these destinations nationwide across Pakistan.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-bold shadow-sm transition disabled:opacity-50"
                >
                  <FiSave className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Shipping Settings'}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: PAYMENT GATEWAYS */}
          {activeTab === 'payment' && (
            <form
              onSubmit={handlePaymentSubmit(onSavePayment)}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6"
            >
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-bold text-slate-900">Payment Gateway Management</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure active payment methods presented to shoppers during checkout.
                </p>
              </div>

              <div className="space-y-6">
                {/* 1. Cash on Delivery */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">Cash on Delivery (COD)</h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                        Recommended for Pakistan
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 max-w-xl">
                      Allow customers to pay physical cash to the courier upon safe receipt and inspection of crockery.
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      {...registerPayment('codEnabled')}
                      defaultChecked={true}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
                  </label>
                </div>

                {/* 2. Direct Bank Wire Transfer */}
                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-900">Direct Bank Wire Transfer (IBFT)</h3>
                      <p className="text-xs text-slate-500 max-w-xl">
                        Shoppers transfer funds directly to your corporate business bank account and upload receipt.
                      </p>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                      <input
                        type="checkbox"
                        {...registerPayment('bankTransferEnabled')}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-slate-900"></div>
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Bank Beneficiary Instructions
                    </label>
                    <input
                      type="text"
                      {...registerPayment('bankDetails')}
                      placeholder="Bank name, IBAN, and account title"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-slate-800"
                    />
                  </div>
                </div>

                {/* 3. Online Cards (Coming Soon) */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/30 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        Online Cards & Digital Wallets (Credit / Debit)
                      </h3>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 uppercase">
                        Coming Soon
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 max-w-xl">
                      Automated checkout with Visa, MasterCard, UnionPay, JazzCash, and EasyPaisa via secured payment gateway proxy.
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      {...registerPayment('onlinePaymentEnabled')}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-bold shadow-sm transition disabled:opacity-50"
                >
                  <FiSave className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Payment Gateways'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
