import React from 'react';
import { ProductCard } from './ProductCard.jsx';
import { ProductSkeleton } from './ProductSkeleton.jsx';
import { PackageOpen, RotateCcw } from 'lucide-react';
import { useStore } from '../store/useStore.ts';

export const ProductGrid = ({ products = [] }) => {
  const { resetFilters, gridColumns, isCatalogLoading } = useStore();

  // If user used the reference's column switcher, respect it; otherwise use the responsive breakpoints from requirement:
  // "Responsive Breakpoints: grid-cols-1 (mobile), grid-cols-2 (tablet md:), grid-cols-3 (small desktop lg:), grid-cols-4 (large desktop xl:)."
  const getGridClasses = () => {
    if (gridColumns === 2) {
      return 'grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5';
    }
    if (gridColumns === 3) {
      return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-3.5';
    }
    if (gridColumns === 5) {
      return 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3';
    }
    // Default crisp 4-column desktop responsive layout
    return 'grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-3.5';
  };

  if (isCatalogLoading && (!products || products.length === 0)) {
    return (
      <div className={getGridClasses()}>
        <ProductSkeleton count={8} />
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="w-full bg-gray-50 border border-dashed border-gray-200 rounded-xl p-12 text-center flex flex-col items-center justify-center space-y-3 my-4">
        <div className="w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 shadow-2xs">
          <PackageOpen className="w-7 h-7" />
        </div>
        <h3 className="text-base font-bold text-gray-900">
          No Products Found
        </h3>
        <p className="text-xs text-gray-500 max-w-sm">
          We couldn't find any crockery items matching your current filters. Try adjusting price limits or clearing category selections.
        </p>
        <button
          onClick={resetFilters}
          className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters</span>
        </button>
      </div>
    );
  }

  return (
    <div className={getGridClasses()}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};
export default ProductGrid;
