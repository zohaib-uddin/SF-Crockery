import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/useStore.ts';
import { FREE_DELIVERY_THRESHOLD, formatPKR } from '../utils/formatters.ts';

export const TopBanner: React.FC = () => {
  const getCartTotal = useStore((state) => state.getCartTotal);
  const cartTotal = getCartTotal();
  const remainingForFreeDelivery = FREE_DELIVERY_THRESHOLD - cartTotal;

  return (
    <div className="bg-black text-white text-[11px] sm:text-xs py-2 px-3 sm:px-5 transition-colors">
      <div className="w-full flex items-center justify-between gap-4">
        {/* Left: Store label on larger screens */}
        <div className="hidden lg:flex items-center text-gray-300 font-medium whitespace-nowrap">
          <span>Official Pakistan Store</span>
        </div>

        {/* Center: Delivery Announcement */}
        <div className="w-full lg:w-auto text-center font-medium tracking-wide">
          {cartTotal === 0 ? (
            <span>Enjoy Free Delivery On Orders Above {formatPKR(FREE_DELIVERY_THRESHOLD)}</span>
          ) : remainingForFreeDelivery > 0 ? (
            <span>
              SPEND <strong className="text-amber-300 font-bold">{formatPKR(remainingForFreeDelivery)}</strong> MORE TO ENJOY FREE DELIVERY
            </span>
          ) : (
            <span className="text-emerald-300 font-semibold">
              Congratulations! Your order qualifies for Free Delivery
            </span>
          )}
        </div>

        {/* Right: Social icons & Quick links */}
        <div className="hidden md:flex items-center gap-4 text-gray-300 shrink-0">
          <div className="flex items-center gap-2.5 pr-3 border-r border-gray-700">
            <a
              href="https://www.facebook.com/share/18e3L87hDX"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="hover:text-white transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95C18.05 21.45 22 17.19 22 12z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/fakharkhan2026"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="hover:text-white transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </a>
            <a
              href="https://www.tiktok.com/@sf.hub.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="TikTok"
              className="hover:text-white transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
              </svg>
            </a>
          </div>

          <Link to="/contact" className="hover:text-white transition-colors uppercase font-medium whitespace-nowrap">
            Contact Us
          </Link>
          <Link to="/contact" className="hover:text-white transition-colors uppercase font-medium whitespace-nowrap">
            FAQs
          </Link>
        </div>
      </div>
    </div>
  );
};
