import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';
import { useStore } from '../store/useStore.ts';

export const Footer: React.FC = () => {
  const [seoExpanded, setSeoExpanded] = useState(false);
  const navigate = useNavigate();
  const { categories, setSelectedCategory, user } = useStore();

  // First 6 dynamic categories added in the catalog
  const topCategories = (categories || []).slice(0, 6);

  const handleCategoryClick = (categoryName: string) => {
    setSelectedCategory(categoryName);
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white border-t border-gray-200 mt-10 pt-6 text-gray-700">
      <div className="w-full px-3 sm:px-5">
        {/* Compact Store Editorial Block */}
        <div className="pb-5 border-b border-gray-200">
          <h2 className="text-base font-bold text-gray-900 mb-1.5">Kitchen & Dining:</h2>
          <div className="text-xs text-gray-600 leading-relaxed space-y-1.5">
            <p>
              <strong>SF Crockery</strong> brings premium tableware, dinner sets, glassware, and kitchen organizers across Pakistan with safe packaging and reliable delivery.
            </p>
            {seoExpanded && (
              <p>
                From porcelain dinnerware and stainless steel cutlery to airtight borosilicate storage jars and serving trays, explore durable, food-grade essentials delivered nationwide to Karachi, Lahore, Islamabad, and beyond.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSeoExpanded(!seoExpanded)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gray-800 hover:text-red-600 transition-colors cursor-pointer"
          >
            <span>{seoExpanded ? 'Read less' : 'Read more'}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${seoExpanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Full-Width 4-Column Main Footer (Flush Left to Right) */}
        <div className="py-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Column 1: Brand & Social Links (Facebook, Instagram, TikTok — No Address, WhatsApp, or Phone) */}
          <div className="space-y-3">
            <BrandLogo size="md" />
            <p className="text-xs text-gray-500 leading-relaxed max-w-xs">
              Curated kitchenware, fine porcelain dinner sets, and dining essentials delivered nationwide.
            </p>

            {/* Social Links: Facebook, Instagram, TikTok */}
            <div className="flex items-center gap-2.5 pt-1 text-gray-800">
              <a
                href="https://www.facebook.com/share/18e3L87hDX"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-black hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95C18.05 21.45 22 17.19 22 12z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/fakharkhan2026"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-black hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href="https://www.tiktok.com/@sf.hub.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-black hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3">
              Quick Links
            </h3>
            <ul className="space-y-2 text-xs text-gray-600">
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-red-600 transition-colors">About Us</Link>
              </li>
              <li>
                <Link to={user ? '/account' : '/login'} className="hover:text-red-600 transition-colors">Account</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-red-600 transition-colors">Contact Us</Link>
              </li>
              <li>
                <Link to="/return-refund" className="hover:text-red-600 transition-colors">Return and Refund Policy</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-red-600 transition-colors">FAQs</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Dynamic Product Categories (First 6 Categories) */}
          <div>
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3">
              Product Categories
            </h3>
            <ul className="space-y-2 text-xs text-gray-600">
              {topCategories.length > 0 ? (
                topCategories.map((cat: any) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleCategoryClick(cat.name)}
                      className="text-left hover:text-red-600 transition-colors cursor-pointer"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))
              ) : (
                <li>
                  <Link to="/" className="hover:text-red-600 transition-colors">All Categories</Link>
                </li>
              )}
            </ul>
          </div>

          {/* Column 4: Our Mission */}
          <div>
            <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-3">
              Our Mission
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Our Mission is to fulfill customer shopping needs with quality imported and local crockery across Pakistan while continuously improving service and care.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Sub-Footer Bar (Full Width Flush Left to Right) */}
      <div className="bg-black text-white text-xs py-3.5 px-3 sm:px-5">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p className="text-gray-400">
            © 2026 SF Crockery. All Rights Reserved
          </p>
          <p className="text-gray-400 flex items-center gap-1.5 justify-center">
            <span>Powered By:</span>
            <strong className="text-white font-semibold">sfmart</strong>
          </p>
        </div>
      </div>
    </footer>
  );
};
