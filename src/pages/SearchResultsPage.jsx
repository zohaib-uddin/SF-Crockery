import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, ChevronRight, Sparkles, Filter } from 'lucide-react';
import { PRODUCTS } from '../data/dummyData.ts';
import { ProductGrid } from '../components/ProductGrid.jsx';
import { ProductSkeleton } from '../components/ProductSkeleton.jsx';
import { useStore } from '../store/useStore.ts';

export const SearchResultsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';

  const [inputVal, setInputVal] = useState(queryParam);
  const [debouncedQuery, setDebouncedQuery] = useState(queryParam);
  const [isLoading, setIsLoading] = useState(false);

  // Sync debounced query with a 300ms delay
  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setDebouncedQuery(inputVal);
      setIsLoading(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [inputVal]);

  // Sync inputVal when URL query param changes
  useEffect(() => {
    setInputVal(queryParam);
    setDebouncedQuery(queryParam);
  }, [queryParam]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchParams(inputVal.trim() ? { q: inputVal.trim() } : {});
  };

  const { products, fetchCatalog } = useStore();

  useEffect(() => {
    if (!products || products.length === 0) {
      fetchCatalog();
    }
  }, [fetchCatalog, products]);

  const matchingProducts = useMemo(() => {
    const list = products && products.length > 0 ? products : PRODUCTS;
    if (!debouncedQuery.trim()) return list;
    const q = debouncedQuery.toLowerCase().trim();
    return list.filter((item) => {
      const matchTitle = (item.title || item.name || '').toLowerCase().includes(q);
      const matchCat = (item.category || '').toLowerCase().includes(q);
      const matchDesc = (item.description || '').toLowerCase().includes(q);
      const matchBrand = (item.brand || '').toLowerCase().includes(q);
      return matchTitle || matchCat || matchDesc || matchBrand;
    });
  }, [debouncedQuery, products]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-4">
        <Link to="/" className="hover:text-black transition-colors">Home</Link>
        <ChevronRight className="w-3 h-3 text-gray-300" />
        <span className="text-gray-800">Search Results</span>
      </nav>

      {/* Search Header Banner */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 sm:p-8 mb-8 space-y-4">
        <div className="max-w-2xl">
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-950 tracking-tight">
            {debouncedQuery.trim() ? (
              <span>Search results for "<strong className="text-red-600 font-bold">{debouncedQuery}</strong>"</span>
            ) : (
              <span>All Crockery Products</span>
            )}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Found <strong className="text-gray-900 font-bold tabular-nums">{matchingProducts.length}</strong> matching item{matchingProducts.length === 1 ? '' : 's'} in kitchen & dining.
          </p>
        </div>

        {/* Live Search Input with Instant Debounce */}
        <form onSubmit={handleSearchSubmit} className="relative max-w-xl flex items-center">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Search plates, jars, trays, cutlery..."
            className="w-full pl-10 pr-24 py-2.5 text-xs sm:text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-black shadow-2xs transition-all"
          />
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5" />
          <button
            type="submit"
            className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-black hover:bg-gray-800 text-white text-xs font-bold rounded-md transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Popular Search Suggestions */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-gray-500">
          <span className="font-semibold text-gray-700">Popular:</span>
          {['Dinner Plates', 'Egg Tray', 'Glass Carafe', 'Melamine', 'Storage Jars', 'Cutlery'].map((tag) => (
            <button
              key={tag}
              onClick={() => {
                setInputVal(tag);
                setSearchParams({ q: tag });
              }}
              className="px-2.5 py-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-full text-[11px] font-medium transition-colors cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Results Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          <ProductSkeleton count={8} />
        </div>
      ) : matchingProducts.length === 0 ? (
        /* No Results State */
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center space-y-4 max-w-lg mx-auto my-6 shadow-2xs">
          <div className="w-14 h-14 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
            <Search className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">
              No products found for "{debouncedQuery}"
            </h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              We couldn't find any crockery items matching your query. Try checking for typos or searching for more general categories.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-2">
            <button
              onClick={() => {
                setInputVal('');
                setSearchParams({});
              }}
              className="px-4 py-2 bg-black text-white text-xs font-bold rounded-lg hover:bg-gray-800 transition-colors"
            >
              Clear Search
            </button>
            <Link
              to="/"
              className="px-4 py-2 border border-gray-300 text-gray-800 text-xs font-bold rounded-lg hover:bg-gray-50 transition-colors"
            >
              Browse All Categories
            </Link>
          </div>
        </div>
      ) : (
        <ProductGrid products={matchingProducts} />
      )}
    </div>
  );
};
export default SearchResultsPage;
