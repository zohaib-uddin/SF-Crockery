import React from 'react';
import { ShieldAlert, RefreshCw, PackageCheck, AlertCircle, CheckCircle2 } from 'lucide-react';

export const ReturnRefundPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-red-600">Peace of Mind Guarantee</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">Return & Refund Policy</h1>
        <p className="text-xs text-gray-600">
          Last updated: 2026. Designed to protect our customers and ensure seamless shopping for crockery products.
        </p>
      </div>

      <div className="space-y-8 text-xs sm:text-sm text-gray-700 leading-relaxed">
        {/* Policy Highlights Card */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-red-600 mx-auto" />
            <h3 className="font-bold text-gray-900 text-xs sm:text-sm">7 Days Return</h3>
            <p className="text-[11px] text-gray-500">Claim return or exchange within 7 days of package delivery.</p>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 text-center space-y-2">
            <ShieldAlert className="w-6 h-6 text-amber-600 mx-auto" />
            <h3 className="font-bold text-gray-900 text-xs sm:text-sm">Zero Breakage Risk</h3>
            <p className="text-[11px] text-gray-500">Full free replacement for any crockery broken during transit.</p>
          </div>
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-5 text-center space-y-2">
            <PackageCheck className="w-6 h-6 text-emerald-600 mx-auto" />
            <h3 className="font-bold text-gray-900 text-xs sm:text-sm">Instant Bank/Wallet Refund</h3>
            <p className="text-[11px] text-gray-500">Refunds processed via JazzCash, EasyPaisa, or direct bank transfer.</p>
          </div>
        </div>

        {/* Section 1: Breakage in Transit Policy */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-7 space-y-3 shadow-2xs">
          <h2 className="text-base font-bold text-gray-950 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>1. What if my crockery arrives broken or chipped?</span>
          </h2>
          <p>
            At SM Crockery, we use heavy-gauge 5-ply cartons, customized honeycomb wraps, and reinforced bubble cushioning. However, handling by courier partners may occasionally cause accidents.
          </p>
          <div className="bg-red-50 text-red-900 p-4 rounded-lg border border-red-100 text-xs font-medium space-y-1.5">
            <p><strong>Crucial Step:</strong> Please record a brief 20-30 second unboxing video when opening your package.</p>
            <p>If you discover any broken or chipped items, simply send photos/video along with your Order ID to our WhatsApp at <strong>+92-305-7157770</strong> within 48 hours.</p>
          </div>
          <p>
            We will immediately ship a brand new replacement piece free of charge, or issue a full refund as per your choice.
          </p>
        </div>

        {/* Section 2: General Returns & Exchanges */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-7 space-y-3 shadow-2xs">
          <h2 className="text-base font-bold text-gray-950">2. Eligibility for Returns & Exchanges</h2>
          <ul className="space-y-2 list-disc pl-5 text-gray-600 text-xs">
            <li>The item must be in its original, unused condition with all tags and original packaging box intact.</li>
            <li>Proof of purchase (invoice or order confirmation SMS/email) must be provided.</li>
            <li>Returns for change of mind: The customer will be responsible for sending the parcel back safely to our Karachi warehouse.</li>
          </ul>
        </div>

        {/* Section 3: Refund Process */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 sm:p-7 space-y-3 shadow-2xs">
          <h2 className="text-base font-bold text-gray-950">3. How Refunds Are Processed</h2>
          <p>
            Once our inspection team receives and verifies the returned item at our Karachi hub, your refund will be processed within <strong>2 to 4 business days</strong> via:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-100 font-medium text-gray-800 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Direct Bank Transfer</span>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-100 font-medium text-gray-800 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>JazzCash Account</span>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg border border-gray-100 font-medium text-gray-800 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>EasyPaisa Account</span>
            </div>
          </div>
        </div>

        {/* Help Banner */}
        <div className="border-t border-gray-200 pt-6 text-center text-xs text-gray-600">
          Have an active return inquiry? Reach our resolution center at <a href="tel:02138381018" className="text-red-600 font-bold hover:underline">021-38381018</a> or WhatsApp <a href="https://wa.me/923057157770" className="text-emerald-700 font-bold hover:underline">+92-305-7157770</a>.
        </div>
      </div>
    </div>
  );
};
export default ReturnRefundPage;
