import React, { useState, useEffect } from 'react';
import { X, RotateCcw, Check, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../store/useStore.ts';

const BRANDS = [
  { name: 'SF Crockery', count: 1818 },
  { name: 'Limon Collection', count: 340 },
  { name: 'Prestige Kitchen', count: 215 },
  { name: 'Vista Melamine', count: 180 },
  { name: 'Royal Porcelain', count: 125 }
];

export const FilterSidebar = ({ isOpen = false, onClose = () => {} }) => {
  const {
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    selectedBrand,
    setSelectedBrand,
    priceRange,
    setPriceRange,
    resetFilters
  } = useStore();

  const [minPrice, setMinPrice] = useState(
    priceRange[0] > 0 ? priceRange[0].toString() : ''
  );
  const [maxPrice, setMaxPrice] = useState(
    priceRange[1] > 0 ? priceRange[1].toString() : ''
  );

  // Synchronize internal inputs with global store price range
  useEffect(() => {
    setMinPrice(priceRange[0] > 0 ? priceRange[0].toString() : '');
    setMaxPrice(priceRange[1] > 0 ? priceRange[1].toString() : '');
  }, [priceRange]);

  // Dynamically compute brands and their real-time product counts from catalog
  const dynamicBrands = React.useMemo(() => {
    const counts = {};
    (products || []).forEach((p) => {
      const b = p.brand || 'SF Crockery';
      counts[b] = (counts[b] || 0) + 1;
    });
    const list = Object.entries(counts).map(([name, count]) => ({ name, count }));
    return list.length > 0 ? list : [{ name: 'SF Crockery', count: (products || []).length }];
  }, [products]);

  const handlePriceApply = (e) => {
    if (e) e.preventDefault();
    const min = parseFloat(minPrice) || 0;
    const max = parseFloat(maxPrice) || 0;
    setPriceRange([min, max]);
    if (isOpen) onClose();
  };

  const handleReset = () => {
    resetFilters();
    setMinPrice('');
    setMaxPrice('');
    if (isOpen) onClose();
  };

  const content = (
    <div className="space-y-6">
      {/* 1. PRICE FILTER BLOCK */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
            <span>PRICE FILTER</span>
            <span className="text-[10px] text-gray-400 font-normal">(PKR)</span>
          </h3>
          {(priceRange[0] > 0 || priceRange[1] > 0) && (
            <button
              type="button"
              onClick={() => {
                setPriceRange([0, 0]);
                setMinPrice('');
                setMaxPrice('');
              }}
              className="text-[10px] text-red-600 font-semibold hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        <form onSubmit={handlePriceApply} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-gray-500 mb-1">Min Price</label>
              <div className="relative flex items-center">
                <span className="absolute left-2.5 text-[11px] font-semibold text-gray-400 select-none">
                  PKR
                </span>
                <input
                  type="number"
                  min="0"
                  max="500000"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min"
                  className="w-full pl-11 pr-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black focus:border-black font-medium text-gray-900 bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-gray-500 mb-1">Max Price</label>
              <div className="relative flex items-center">
                <span className="absolute left-2.5 text-[11px] font-semibold text-gray-400 select-none">
                  PKR
                </span>
                <input
                  type="number"
                  min="0"
                  max="500000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max"
                  className="w-full pl-11 pr-2 py-1.5 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-black focus:border-black font-medium text-gray-900 bg-white"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2 bg-black hover:bg-gray-800 active:scale-[0.99] text-white text-xs font-bold rounded shadow-2xs transition-colors cursor-pointer"
          >
            Apply Price Filter
          </button>
        </form>
      </div>

      {/* 2. CATEGORIES FILTER LIST */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            CATEGORIES
          </h3>
          {selectedCategory !== 'all' && (
            <button
              onClick={() => setSelectedCategory('all')}
              className="text-[10px] text-red-600 font-semibold hover:underline"
            >
              Clear
            </button>
          )}
        </div>

        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {/* All Categories Option */}
          <label className="flex items-center gap-2.5 py-1 px-1 rounded hover:bg-gray-50 cursor-pointer text-xs group">
            <input
              type="checkbox"
              checked={selectedCategory === 'all'}
              onChange={() => setSelectedCategory('all')}
              className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer accent-black"
            />
            <span className={`flex-1 transition-colors ${
              selectedCategory === 'all' ? 'font-bold text-red-600' : 'text-gray-700 group-hover:text-black'
            }`}>
              All Categories
            </span>
          </label>

          {(categories || []).map((cat) => {
            const isChecked = selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <label
                key={cat.id}
                className="flex items-center gap-2.5 py-1 px-1 rounded hover:bg-gray-50 cursor-pointer text-xs group"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => setSelectedCategory(isChecked ? 'all' : cat.name)}
                  className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer accent-black"
                />
                <span className={`flex-1 truncate transition-colors ${
                  isChecked ? 'font-bold text-red-600' : 'text-gray-700 group-hover:text-black'
                }`}>
                  {cat.name}
                </span>
                <span className="text-[10px] text-gray-400 tabular-nums">
                  ({cat.products_count ?? cat.count ?? 0})
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 3. BRANDS FILTER BLOCK (Dynamic) */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            BRANDS
          </h3>
          {selectedBrand !== 'all' && (
            <button
              onClick={() => setSelectedBrand('all')}
              className="text-[10px] text-red-600 font-semibold hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {/* All Brands Option */}
          <label className="flex items-center gap-2.5 py-1 px-1 rounded hover:bg-gray-50 cursor-pointer text-xs group">
            <input
              type="checkbox"
              checked={selectedBrand === 'all'}
              onChange={() => setSelectedBrand('all')}
              className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer accent-black"
            />
            <span className={`flex-1 font-medium transition-colors ${
              selectedBrand === 'all' ? 'text-red-600 font-bold' : 'text-gray-700 group-hover:text-black'
            }`}>
              All Brands
            </span>
          </label>

          {dynamicBrands.map((brand) => {
            const isChecked = selectedBrand.toLowerCase() === brand.name.toLowerCase();
            return (
              <label
                key={brand.name}
                className="flex items-center gap-2.5 py-1 px-1 rounded hover:bg-gray-50 cursor-pointer text-xs group"
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => setSelectedBrand(isChecked ? 'all' : brand.name)}
                  className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer accent-black"
                />
                <span className={`flex-1 transition-colors ${
                  isChecked ? 'font-bold text-red-600' : 'text-gray-700 group-hover:text-black'
                }`}>
                  {brand.name}
                </span>
                <span className="text-[10px] text-gray-400 tabular-nums">
                  ({brand.count})
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* 4. RESET ALL FILTERS BUTTON */}
      <button
        onClick={handleReset}
        className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold rounded-lg border border-gray-300 shadow-2xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99]"
      >
        <RotateCcw className="w-3.5 h-3.5 text-gray-600" />
        <span>Reset All Filters</span>
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block lg:w-60 xl:w-64 shrink-0 sticky top-24 self-start">
        {content}
      </aside>

      {/* Mobile Slide-Out Drawer / Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop Overlay */}
          <div
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-2xs transition-opacity animate-in fade-in duration-200"
          />

          {/* Drawer Body */}
          <div className="fixed inset-y-0 left-0 max-w-xs w-full bg-white shadow-2xl flex flex-col justify-between z-50 animate-in slide-in-from-left duration-300">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-gray-900" />
                <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">
                  Filter Products
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-full text-gray-500 hover:text-black hover:bg-gray-100"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Filters */}
            <div className="p-4 overflow-y-auto flex-1">
              {content}
            </div>

            {/* Mobile Footer with Apply Action */}
            <div className="p-4 border-t border-gray-200 bg-gray-50 flex gap-2">
              <button
                onClick={handleReset}
                className="flex-1 py-2.5 bg-white border border-gray-300 text-gray-700 text-xs font-semibold rounded-md"
              >
                Reset
              </button>
              <button
                onClick={() => {
                  handlePriceApply();
                  onClose();
                }}
                className="flex-1 py-2.5 bg-black text-white text-xs font-bold rounded-md uppercase tracking-wider"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
export default FilterSidebar;
