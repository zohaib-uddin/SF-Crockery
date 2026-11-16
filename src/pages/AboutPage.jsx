import React from 'react';
import { ShieldCheck, Truck, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPage = () => {
  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-8 sm:py-12 space-y-10">
      {/* Page Header */}
      <div className="max-w-2xl space-y-2.5 border-b border-gray-200 pb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-red-600">
          About Us
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          About SM Crockery
        </h1>
        <p className="text-sm text-gray-600 leading-relaxed">
          Bringing durable, food-grade tableware, dinner sets, and kitchen organizers to homes across Pakistan.
        </p>
      </div>

      {/* Main Content: Story & Mission + Promise */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Short Story & Mission */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-gray-950">Who We Are</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              <strong>SM Crockery</strong> is an online kitchenware and crockery store dedicated to offering stylish, everyday and hosting tableware at fair prices for Pakistani households.
            </p>
            <p className="text-sm text-gray-600 leading-relaxed">
              From porcelain dinner sets and stainless steel cutlery to borosilicate glassware and kitchen storage essentials, each product is selected for practical use and lasting finish.
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-2.5">
            <h2 className="text-base font-bold text-gray-950">Our Mission</h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Our mission is to fulfill customer shopping needs with quality imported and local crockery across Pakistan—backed by protective packaging, transparent pricing, and attentive support.
            </p>
          </div>
        </div>

        {/* Right: Store Promise */}
        <div className="lg:col-span-5 bg-gray-50 border border-gray-200 rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-gray-950 uppercase tracking-wider border-b border-gray-200 pb-3">
            The SM Crockery Promise
          </h3>
          <ul className="space-y-4 text-xs sm:text-sm text-gray-700">
            <li className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-900">100% Food-Grade Quality</p>
                <p className="text-xs text-gray-600 mt-0.5">Lead-free ceramic glazes, BPA-free storage, and durable steel.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Truck className="w-4 h-4 text-gray-800 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-900">Protected Nationwide Delivery</p>
                <p className="text-xs text-gray-600 mt-0.5">Multi-layer bubble cushioning for safe delivery across Pakistan.</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-gray-900">7-Day Replacement Support</p>
                <p className="text-xs text-gray-600 mt-0.5">Quick replacement for any item damaged in transit.</p>
              </div>
            </li>
          </ul>
        </div>
      </div>

      {/* Light Storefront-Aligned Bottom CTA */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm sm:text-base font-bold text-gray-950">
            Need help with an order or bulk inquiry?
          </h3>
          <p className="text-xs text-gray-600">
            Reach out through our contact form and our team will assist you promptly.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-black hover:bg-gray-800 text-white px-4 py-2.5 rounded-lg text-xs font-bold transition-colors"
          >
            <span>Contact Us</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-white hover:bg-gray-100 text-gray-900 border border-gray-300 px-4 py-2.5 rounded-lg text-xs font-bold transition-colors"
          >
            <span>Browse Store</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
export default AboutPage;
