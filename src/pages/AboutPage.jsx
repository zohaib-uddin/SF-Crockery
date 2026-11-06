import React from 'react';
import { ShieldCheck, Truck, Sparkles, HeartHandshake, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPage = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
        <span className="text-xs font-bold uppercase tracking-wider text-red-600">About SM Crockery</span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-950 tracking-tight">
          Pakistan's Premier Kitchen & Crockery Destination
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
          Bringing elegance, organization, and culinary delight into Pakistani homes through curated tableware, dinner sets, and kitchen storage essentials.
        </p>
      </div>

      {/* Story Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center mb-16">
        <div className="space-y-4 text-xs sm:text-sm text-gray-700 leading-relaxed">
          <h2 className="text-lg font-bold text-gray-950">Who We Are</h2>
          <p>
            Established with a passion for quality homemaking, <strong>SM Crockery</strong> began with a clear purpose: to bridge the gap between premium international dinnerware aesthetics and affordable, accessible pricing for every household in Pakistan.
          </p>
          <p>
            From durable porcelain and stoneware dinner plates to precision stainless steel cutlery, handcrafted wooden egg holders, airtight dry food storage containers, and crystal-clear borosilicate glassware, every piece in our collection is handpicked for durability and timeless appeal.
          </p>
          <p>
            Operating directly from Karachi's central business and industrial hub (Dhedhi Business Avenue, SITE Area), we deliver safely packed crockery to customers across Karachi, Lahore, Islamabad, Rawalpindi, Peshawar, Multan, and throughout Pakistan.
          </p>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 sm:p-8 space-y-4">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">The SM Crockery Standard</h3>
          <ul className="space-y-3 text-xs text-gray-600">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>100% Food-Grade Safe:</strong> Lead-free glazes, BPA-free plastics, and medical-grade stainless steel.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span><strong>Breakage-Free Bubble Packaging:</strong> Multi-layer protective cushioning to ensure zero in-transit chips or cracks.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <HeartHandshake className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span><strong>7-Day Replacement Guarantee:</strong> Hassle-free claim process if any item arrives damaged or defective.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span><strong>Free Delivery:</strong> All orders exceeding PKR 5,000 qualify for nationwide free shipping.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Contact Quick Strip */}
      <div className="bg-black text-white rounded-xl p-8 text-center space-y-4">
        <h3 className="text-lg font-bold">Have Questions or Bulk Corporate Inquiries?</h3>
        <p className="text-xs text-gray-300 max-w-lg mx-auto">
          Our dedicated crockery specialists are available Monday to Saturday to assist you with wedding gifts, bridal collections, and restaurant supplies.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <a
            href="tel:02138381018"
            className="inline-flex items-center gap-2 bg-white text-black hover:bg-gray-100 px-4 py-2 rounded-md text-xs font-bold transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call 021-38381018</span>
          </a>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-xs font-bold transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Contact Us Online</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
export default AboutPage;
