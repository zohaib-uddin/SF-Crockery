import React from 'react';
import { RefreshCw, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const ReturnRefundPage = () => {
  return (
    <div className="w-full max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-12">
      {/* Page Header */}
      <div className="max-w-2xl space-y-2 border-b border-gray-200 pb-6 mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-red-600">
          Customer Protection
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          Return & Refund Policy
        </h1>
        <p className="text-xs sm:text-sm text-gray-600">
          Clear, fair guidelines designed to protect every crockery and kitchenware order.
        </p>
      </div>

      <div className="space-y-6 text-xs sm:text-sm text-gray-700 leading-relaxed">
        {/* Three Core Guarantees */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-2">
            <RefreshCw className="w-5 h-5 text-red-600" />
            <h3 className="font-bold text-gray-950 text-sm">7-Day Return Window</h3>
            <p className="text-xs text-gray-600">
              Request a return or exchange within 7 days of receiving your order.
            </p>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-gray-950 text-sm">Transit Breakage Cover</h3>
            <p className="text-xs text-gray-600">
              Free replacement or refund for any crockery item damaged during shipping.
            </p>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-2">
            <CheckCircle2 className="w-5 h-5 text-gray-900" />
            <h3 className="font-bold text-gray-950 text-sm">2–4 Day Refunds</h3>
            <p className="text-xs text-gray-600">
              Processed promptly via Bank Transfer, JazzCash, or EasyPaisa after inspection.
            </p>
          </div>
        </div>

        {/* Policy Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-gray-950">
              1. Damaged or Broken Items
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              Every order is packed in reinforced cartons with protective cushioning. If an item arrives chipped or broken, please record a short unboxing clip within 48 hours of delivery.
            </p>
            <p className="text-xs sm:text-sm text-gray-600">
              Submit your Order ID and issue details via our{' '}
              <Link to="/contact" className="text-red-600 font-semibold hover:underline">
                Contact Us
              </Link>{' '}
              page or email{' '}
              <a href="mailto:support@sfcrockery.pk" className="text-gray-900 font-semibold hover:underline">
                support@sfcrockery.pk
              </a>{' '}
              for a free replacement or full refund.
            </p>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-bold text-gray-950">
              2. Return Eligibility & Refunds
            </h2>
            <ul className="space-y-2 list-disc pl-4 text-xs sm:text-sm text-gray-600">
              <li>Items must be unused, unwashed, and in their original packaging box.</li>
              <li>Order invoice or confirmation email must accompany the return request.</li>
              <li>For change-of-mind returns, return courier charges are covered by the customer.</li>
              <li>Approved refunds are issued within 2 to 4 business days via Bank Transfer, JazzCash, or EasyPaisa.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ReturnRefundPage;
