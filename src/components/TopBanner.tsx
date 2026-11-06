import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/useStore.ts';
import { FREE_DELIVERY_THRESHOLD, formatPKR } from '../utils/formatters.ts';

export const TopBanner: React.FC = () => {
  const getCartTotal = useStore((state) => state.getCartTotal);
  const cartTotal = getCartTotal();
  const remainingForFreeDelivery = FREE_DELIVERY_THRESHOLD - cartTotal;

  return (
    <div className="bg-black text-white text-[11px] sm:text-xs py-2 px-4 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Left: Optional subtle spacer or badge on larger screens */}
        <div className="hidden lg:flex items-center gap-3 text-gray-400">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          <span>Official Pakistan Store</span>
        </div>

        {/* Center: Delivery Announcement (Strictly requested by user) */}
        <div className="w-full lg:w-auto text-center font-medium tracking-wide">
          {cartTotal === 0 ? (
            <span>Enjoy Free Delivery On Orders Above {formatPKR(FREE_DELIVERY_THRESHOLD)}</span>
          ) : remainingForFreeDelivery > 0 ? (
            <span>
              SPEND <strong className="text-amber-300 font-bold">{formatPKR(remainingForFreeDelivery)}</strong> MORE TO ENJOY FREE DELIVERY
            </span>
          ) : (
            <span className="text-emerald-300 font-semibold">
              🎉 Congratulations! Your order qualifies for Free Delivery
            </span>
          )}
        </div>

        {/* Right: Social icons & Quick info links (Matching reference image) */}
        <div className="hidden md:flex items-center gap-4 text-gray-300">
          {/* Social Icons */}
          <div className="flex items-center gap-2.5 pr-3 border-r border-gray-700">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="hover:text-white transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95C18.05 21.45 22 17.19 22 12z" />
              </svg>
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="hover:text-white transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </a>
            <a
              href="https://wa.me/923057157770"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="hover:text-emerald-400 transition-colors"
            >
              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.1-.476-.15-.677.15-.2.301-.777.978-.952 1.179-.175.2-.351.226-.652.075-.301-.15-1.27-.468-2.42-1.493-.895-.798-1.5-1.783-1.675-2.084-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.2-.301.301-.501.1-.2.05-.376-.025-.526-.075-.15-.677-1.631-.927-2.233-.244-.587-.492-.507-.677-.517-.175-.01-.376-.01-.576-.01-.2 0-.526.075-.802.376-.276.301-1.053 1.028-1.053 2.508s1.078 2.909 1.229 3.11c.15.2 2.12 3.238 5.137 4.542.717.311 1.278.497 1.714.636.72.229 1.376.197 1.895.119.578-.087 1.78-.727 2.031-1.43.25-.702.25-1.304.175-1.43-.075-.126-.276-.201-.577-.351zM12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.176L2 22l4.982-1.307C8.423 21.522 10.153 22 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2z" />
              </svg>
            </a>
          </div>

          <Link to="/contact" className="hover:text-white transition-colors uppercase font-medium">
            Contact Us
          </Link>
          <Link to="/contact" className="hover:text-white transition-colors uppercase font-medium">
            FAQs
          </Link>
        </div>
      </div>
    </div>
  );
};
