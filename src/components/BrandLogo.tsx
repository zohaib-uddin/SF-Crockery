import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ className = '', size = 'md', showTagline = false }) => {
  const sizeClasses = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-3xl',
  };

  return (
    <Link to="/" className={`inline-flex items-center gap-2 group select-none ${className}`}>
      {/* Icon Emblem: Stylized Cloche / Plate Mark */}
      <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-black text-white font-bold text-sm tracking-tighter group-hover:bg-red-600 transition-colors shadow-sm">
        <span>SM</span>
        <div className="absolute -bottom-0.5 w-3 h-0.5 bg-red-500 rounded-full"></div>
      </div>

      <div className="flex flex-col">
        <div className={`font-extrabold tracking-tight text-gray-950 flex items-center ${sizeClasses[size]}`}>
          <span>SM Crockery</span>
          <span className="text-red-600 ml-0.5">.pk</span>
        </div>
        {showTagline && (
          <span className="text-[10px] uppercase font-semibold text-gray-500 tracking-wider">
            Premium Kitchen & Dining
          </span>
        )}
      </div>
    </Link>
  );
};
