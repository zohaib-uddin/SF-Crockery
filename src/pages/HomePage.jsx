import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Filter, SlidersHorizontal, Sparkles } from 'lucide-react';
import { CategoryGrid } from '../components/CategoryGrid.jsx';
import { FilterSidebar } from '../components/FilterSidebar.jsx';
import { SortDropdown } from '../components/SortDropdown.jsx';
import { ProductGrid } from '../components/ProductGrid.jsx';
import { useStore } from '../store/useStore.ts';

export const HomePage = () => {
  const {
    products,
    fetchCatalog,
    searchQuery,
    selectedCategory,
    selectedBrand,
    priceRange,
    sortOption,
    gridColumns,
    setGridColumns,
    resetFilters
  } = useStore();

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  // Compute filtered & sorted products from database catalog
  const filteredProducts = useMemo(() => {
    return (products || []).filter((item) => {
      // 1. Search Query filter
      if (searchQuery && searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = (item.title || item.name || '').toLowerCase().includes(q);
        const matchesCategory = (item.category || '').toLowerCase().includes(q);
        const matchesDescription = (item.description || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesCategory && !matchesDescription) return false;
      }

      // 2. Category filter
      if (selectedCategory && selectedCategory !== 'all') {
        if (item.category.toLowerCase() !== selectedCategory.toLowerCase()) {
          return false;
        }
      }

      // 3. Brand filter
      if (selectedBrand && selectedBrand !== 'all') {
        const itemBrand = (item.brand || 'SM Crockery').toLowerCase();
        if (itemBrand !== selectedBrand.toLowerCase()) return false;
      }

      // 4. Price range filter (only apply if set)
      if (priceRange[0] > 0 || priceRange[1] > 0) {
        const price = Number(item.discountedPrice || item.price || 0);
        const min = priceRange[0] || 0;
        const max = priceRange[1] > 0 ? priceRange[1] : Infinity;
        if (price < min || price > max) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      switch (sortOption) {
        case 'newest':
          return String(b.id).localeCompare(String(a.id));
        case 'price-low':
          return (a.discountedPrice || a.price) - (b.discountedPrice || b.price);
        case 'price-high':
          return (b.discountedPrice || b.price) - (a.discountedPrice || a.price);
        case 'discount-high':
          return (b.discountPercent || b.discountPercentage || 0) - (a.discountPercent || a.discountPercentage || 0);
        case 'alpha-asc':
          return (a.title || a.name || '').localeCompare(b.title || b.name || '');
        case 'featured':
        default:
          return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      }
    });
  }, [products, searchQuery, selectedCategory, selectedBrand, priceRange, sortOption]);

  const isPriceFiltered = priceRange[0] > 0 || priceRange[1] > 0;
  const activeFiltersCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (selectedBrand !== 'all' ? 1 : 0) +
    (isPriceFiltered ? 1 : 0) +
    (searchQuery ? 1 : 0);

  return (
    <div className="w-full px-3 sm:px-5 py-4">
      {/* 1. Breadcrumb navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
        <Link to="/" className="hover:text-black transition-colors">HOME</Link>
        <ChevronRight className="w-3 h-3 text-gray-300" />
        <span className="text-gray-800">
          {selectedCategory === 'all' ? 'KITCHEN & DINING' : selectedCategory.toUpperCase()}
        </span>
      </nav>

      {/* 2. Top Browse Categories Section (CategoryGrid) */}
      <CategoryGrid />

      {/* 3. Catalog Header Bar: Title, Count, Column Switchers & Sorting Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight uppercase flex items-center gap-2">
            <span>{selectedCategory === 'all' ? 'KITCHEN & DINING' : selectedCategory}</span>
            <span className="text-xs font-semibold text-gray-400 normal-case tracking-normal">
              ({filteredProducts.length} items)
            </span>
          </h1>
          {searchQuery && (
            <p className="text-xs text-gray-500 mt-0.5">
              Showing search results for "<strong className="text-gray-900">{searchQuery}</strong>"
            </p>
          )}
        </div>

        {/* Right Controls: Density Switchers + Sort Dropdown + Mobile Filter Trigger */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          {/* Mobile Filter Button */}
          <button
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden flex items-center gap-2 px-3.5 py-2 text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-lg border border-gray-300 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFiltersCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-bold">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Desktop Column Density Switcher (2, 3, 4, 5 columns) */}
          <div className="hidden md:flex items-center gap-1 bg-gray-50 p-1 rounded-lg border border-gray-200">
            {[2, 3, 4, 5].map((cols) => (
              <button
                key={cols}
                onClick={() => setGridColumns(cols)}
                className={`p-1.5 rounded transition-all cursor-pointer ${
                  gridColumns === cols
                    ? 'bg-white shadow-2xs text-black border border-gray-200'
                    : 'text-gray-400 hover:text-gray-700'
                }`}
                title={`${cols} Columns View`}
                aria-label={`${cols} Columns View`}
              >
                <div className="flex items-center gap-0.5 h-3.5">
                  {[...Array(cols)].map((_, i) => (
                    <div
                      key={i}
                      className={`w-1 h-3.5 rounded-2xs ${
                        gridColumns === cols ? 'bg-black' : 'bg-gray-300'
                      }`}
                    />
                  ))}
                </div>
              </button>
            ))}
          </div>

          {/* Sort Dropdown Component */}
          <SortDropdown />
        </div>
      </div>

      {/* 4. Core Page Layout: Desktop 2-column (Sidebar Left, Grid Right) / Mobile 1-column stacked */}
      <div className="flex flex-col lg:flex-row gap-2.5 lg:gap-3 items-start">
        {/* Left Sticky Sidebar / Mobile Slide-Out Drawer */}
        <FilterSidebar
          isOpen={mobileFilterOpen}
          onClose={() => setMobileFilterOpen(false)}
        />

        {/* Right Main Content: Product Grid */}
        <main className="flex-1 w-full min-w-0">
          {/* Active Filter Pills Bar */}
          {activeFiltersCount > 0 && (
            <div className="mb-4 p-2.5 bg-gray-50 rounded-lg border border-gray-100 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-gray-500 font-semibold">Active Filters:</span>

              {selectedCategory !== 'all' && (
                <span className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-gray-800 px-2.5 py-1 rounded-md text-xs font-medium shadow-2xs">
                  Category: <strong>{selectedCategory}</strong>
                  <button
                    onClick={() => useStore.getState().setSelectedCategory('all')}
                    className="hover:text-red-500 text-gray-400 font-bold ml-0.5 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}

              {selectedBrand !== 'all' && (
                <span className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-gray-800 px-2.5 py-1 rounded-md text-xs font-medium shadow-2xs">
                  Brand: <strong>{selectedBrand}</strong>
                  <button
                    onClick={() => useStore.getState().setSelectedBrand('all')}
                    className="hover:text-red-500 text-gray-400 font-bold ml-0.5 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}

              {isPriceFiltered && (
                <span className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-gray-800 px-2.5 py-1 rounded-md text-xs font-medium shadow-2xs">
                  Price: <strong>Rs. {priceRange[0]} - {priceRange[1] > 0 ? `Rs. ${priceRange[1]}` : 'Any'}</strong>
                  <button
                    onClick={() => useStore.getState().setPriceRange([0, 0])}
                    className="hover:text-red-500 text-gray-400 font-bold ml-0.5 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}

              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 bg-white border border-gray-200 text-gray-800 px-2.5 py-1 rounded-md text-xs font-medium shadow-2xs">
                  Keyword: <strong>"{searchQuery}"</strong>
                  <button
                    onClick={() => useStore.getState().setSearchQuery('')}
                    className="hover:text-red-500 text-gray-400 font-bold ml-0.5 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              )}

              <button
                onClick={resetFilters}
                className="text-red-600 hover:text-red-800 font-semibold underline ml-auto text-xs cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Product Grid Component */}
          <ProductGrid products={filteredProducts} />
        </main>
      </div>
    </div>
  );
};
export default HomePage;
