import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ArrowUpDown } from 'lucide-react';
import { useStore } from '../store/useStore.ts';

export const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured Product' },
  { id: 'newest', label: 'New Arrivals' },
  { id: 'price-low', label: 'Price (Low - High)' },
  { id: 'price-high', label: 'Price (High - Low)' },
  { id: 'discount-high', label: 'Discount % (High - Low)' },
  { id: 'alpha-asc', label: 'Alphabetical (A - Z)' },
];

export const SortDropdown = () => {
  const { sortOption, setSortOption } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentOption = SORT_OPTIONS.find((opt) => opt.id === sortOption) || SORT_OPTIONS[0];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full sm:w-auto" ref={dropdownRef}>
      {/* Dropdown Trigger Button */}
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <span className="text-xs font-semibold text-gray-500 hidden sm:inline whitespace-nowrap">
          Sort by:
        </span>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full sm:w-56 flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-gray-900 bg-white border border-gray-300 rounded-lg shadow-2xs hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-black transition-all cursor-pointer"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <div className="flex items-center gap-2 truncate">
            <ArrowUpDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            <span className="truncate">{currentOption.label}</span>
          </div>
          <ChevronDown className={`w-3.5 h-3.5 text-gray-500 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 w-full sm:w-56 bg-white border border-gray-200 rounded-lg shadow-xl py-1.5 z-30 animate-in fade-in-50 zoom-in-95 duration-150">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                setSortOption(opt.id);
                setIsOpen(false);
              }}
              className={`w-full text-left px-3.5 py-2 text-xs font-medium transition-colors flex items-center justify-between ${
                sortOption === opt.id
                  ? 'bg-red-50 text-red-600 font-bold'
                  : 'text-gray-700 hover:bg-gray-50 hover:text-black'
              }`}
              role="option"
              aria-selected={sortOption === opt.id}
            >
              <span>{opt.label}</span>
              {sortOption === opt.id && (
                <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
export default SortDropdown;
