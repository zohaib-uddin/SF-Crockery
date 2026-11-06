import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, MapPin, Phone, MessageSquare } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';

export const Footer: React.FC = () => {
  const [seoExpanded, setSeoExpanded] = useState(false);

  return (
    <footer className="bg-white border-t border-gray-200 mt-16 pt-10 text-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* SEO Editorial / Informational Block (Matching the reference screenshot exactly) */}
        <div className="pb-10 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Kitchen & Dining:</h2>
          <div className="text-xs text-gray-600 leading-relaxed max-w-5xl space-y-2">
            <p>
              Who likes to work in a messy kitchen? No one. We prefer messing it up while cooking a delicious meal, but even after that we want to put things right back in their place. It creates a peaceful and inspiring atmosphere when everything is neatly organized in the house, especially in the kitchen. <strong>SM Crockery</strong> has all the kitchen & dining accessories in Pakistan to help you maintain and beautify your cooking and dining spaces.
            </p>
            {seoExpanded && (
              <p className="animate-in fade-in duration-300">
                Kitchen accessories and premium crockery are necessarily required for orderly managing your everyday home life. From luxury porcelain dinnerware, high-grade gold electroplated stainless steel cutlery, airtight borosilicate glass jars to handcrafted wooden egg holders and fruit platters, SM Crockery brings you durable, food-grade, aesthetic tableware with fast nationwide home delivery across Karachi, Lahore, Islamabad, and all cities in Pakistan.
              </p>
            )}
          </div>
          <button
            onClick={() => setSeoExpanded(!seoExpanded)}
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-gray-800 hover:text-red-600 transition-colors cursor-pointer"
          >
            <span>{seoExpanded ? 'Read less' : 'Read more'}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${seoExpanded ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Multi-Column Main Footer */}
        <div className="py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Column 1: Brand Info & Contact Address */}
          <div className="space-y-4">
            <BrandLogo size="md" />

            {/* Social Icons */}
            <div className="flex items-center gap-3 pt-1 text-gray-800">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-black hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95C18.05 21.45 22 17.19 22 12z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-black hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href="https://wa.me/923057157770"
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
              </a>
            </div>

            <div className="text-xs text-gray-600 space-y-2 pt-2">
              <div>
                <strong className="block text-gray-900 font-semibold mb-0.5">Address:</strong>
                <span>Dhedhi Business Avenue, SITE AREA, Karachi, Pakistan</span>
              </div>
              <div>
                <strong className="block text-gray-900 font-semibold mb-0.5">Whatsapp:</strong>
                <a href="https://wa.me/923057157770" className="hover:text-red-600 font-medium">
                  +92-305-7157770
                </a>
              </div>
              <div>
                <strong className="block text-gray-900 font-semibold mb-0.5">Phone-No:</strong>
                <a href="tel:02138381018" className="hover:text-red-600 font-medium">
                  021-38381018
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-xs text-gray-600">
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Home</Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-red-600 transition-colors">About Us</Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-red-600 transition-colors">Account</Link>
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

          {/* Column 3: Product Categories */}
          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">
              Product Categories
            </h3>
            <ul className="space-y-2.5 text-xs text-gray-600">
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Made in Pakistan</Link>
              </li>
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Exclusive Dinnerware Collection</Link>
              </li>
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Cookware & Pots</Link>
              </li>
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Kitchen & Dining</Link>
              </li>
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Storage & Organizers</Link>
              </li>
              <li>
                <Link to="/" className="hover:text-red-600 transition-colors">Clearance & Sale Items</Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Our Mission */}
          <div>
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-4">
              Our Mission
            </h3>
            <div className="text-xs text-gray-600 leading-relaxed space-y-3">
              <p>
                Our Mission is to fulfill Customers Shopping needs with imported and local premium crockery products through SM Crockery Online Shopping in Pakistan.
              </p>
              <p>
                Retail, Corporate Network & We are always looking to improve our service to customers and this means listening to what our customers want.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Sub-Footer Bar */}
      <div className="bg-black text-white text-xs py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p className="text-gray-400">
            © 2026 SM Crockery. All Rights Reserved
          </p>
          <p className="text-gray-400 flex items-center gap-1.5 justify-center">
            <span>Powered By:</span>
            <strong className="text-white font-semibold">smmart</strong>
          </p>
        </div>
      </div>
    </footer>
  );
};
