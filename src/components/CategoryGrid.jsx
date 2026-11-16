import React, { useRef, useState } from 'react';
import {
  CookingPot,
  Utensils,
  Box,
  Layers,
  Coffee,
  Maximize2,
  Wine,
  Disc,
  Scissors,
  Droplets,
  Sparkles,
  CupSoda,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useStore } from '../store/useStore.ts';

const categoryIcons = {
  'Cookware': CookingPot,
  'Kitchen Tools': Utensils,
  'Food Storage': Box,
  'Kitchen Storage & Org': Layers,
  'Dining & Serverware': Coffee,
  'Dinner Sets': Coffee,
  'Glassware & Mugs': Wine,
  'Serveware & Trays': Maximize2,
  'Trays & Servings': Maximize2,
  'Cutlery & Utensils': Utensils,
  'Glassware': Wine,
  'Bakeware': Disc,
  'Knife & Accessories': Scissors,
  'Sink Accessories': Droplets,
  'Accessories': Sparkles,
  'Tea & Coffee Sets': CupSoda,
  'Tea Accessories': CupSoda
};

const CategoryButton = ({ cat, isSelected, onClick }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const IconComponent = categoryIcons[cat.name] || categoryIcons[cat.shortName] || Utensils;
  const displayImage = cat.image_url || cat.imageUrl;

  return (
    <button
      type="button"
      onClick={() => onClick(cat.name)}
      className={`group shrink-0 snap-start flex flex-col items-center justify-center px-2.5 py-2 rounded-lg border transition-all duration-200 cursor-pointer w-20 sm:w-24 lg:w-auto ${
        isSelected
          ? 'bg-red-50/90 border-red-600 ring-1 ring-red-600 text-red-700 shadow-xs'
          : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700 hover:text-black'
      }`}
    >
      {/* Compact Category Thumbnail / Icon Avatar */}
      <div
        className={`relative w-9 h-9 rounded-full overflow-hidden border bg-white flex items-center justify-center mb-1.5 transition-transform duration-200 group-hover:scale-105 ${
          isSelected ? 'border-red-300' : 'border-gray-200'
        }`}
      >
        {displayImage && !imgFailed ? (
          <img
            src={displayImage}
            alt={cat.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover rounded-full"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <IconComponent className={`w-4 h-4 ${isSelected ? 'text-red-600' : 'text-gray-700'}`} />
        )}
      </div>

      {/* Single-line Truncated Category Label */}
      <span
        className={`text-[11px] font-semibold text-center leading-tight truncate w-full transition-colors ${
          isSelected ? 'text-red-700 font-bold' : 'text-gray-800'
        }`}
      >
        {cat.shortName || cat.name}
      </span>

      {/* Count */}
      <span className={`text-[10px] mt-0.5 tabular-nums ${isSelected ? 'text-red-500' : 'text-gray-400'}`}>
        ({cat.products_count ?? cat.count ?? 0})
      </span>
    </button>
  );
};

export const CategoryGrid = () => {
  const { selectedCategory, setSelectedCategory, categories } = useStore();
  const categoryList = categories || [];
  const scrollContainerRef = useRef(null);

  const handleCategoryClick = (catName) => {
    if (selectedCategory.toLowerCase() === catName.toLowerCase()) {
      setSelectedCategory('all');
    } else {
      setSelectedCategory(catName);
    }
  };

  const handleScroll = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -240 : 240;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full mb-5 relative">
      {/* Compact Section Header with Left/Right Nav Arrows */}
      <div className="flex items-center justify-between mb-2.5">
        <h2 className="text-xs sm:text-sm font-bold text-gray-900 uppercase tracking-wider">
          Browse Categories
        </h2>
        <div className="flex items-center gap-2.5">
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline transition-colors cursor-pointer"
            >
              Clear Filter
            </button>
          )}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              aria-label="Scroll left"
              className="w-6 h-6 rounded-full bg-gray-100 hover:bg-black hover:text-white text-gray-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              aria-label="Scroll right"
              className="w-6 h-6 rounded-full bg-gray-100 hover:bg-black hover:text-white text-gray-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Padded Container so active border-radius and ring are completely visible on top, left, right & bottom */}
      <div
        ref={scrollContainerRef}
        className="flex overflow-x-auto snap-x snap-mandatory lg:grid lg:grid-cols-6 xl:grid-cols-11 gap-2 sm:gap-2.5 p-1 no-scrollbar scroll-smooth"
      >
        {/* All Products Item */}
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`group shrink-0 snap-start flex flex-col items-center justify-center px-2.5 py-2 rounded-lg border transition-all duration-200 cursor-pointer w-20 sm:w-24 lg:w-auto ${
            selectedCategory === 'all'
              ? 'bg-red-50/90 border-red-600 ring-1 ring-red-600 text-red-700 shadow-xs'
              : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700 hover:text-black'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-full bg-white border flex items-center justify-center mb-1.5 transition-transform duration-200 group-hover:scale-105 ${
              selectedCategory === 'all' ? 'border-red-300' : 'border-gray-200'
            }`}
          >
            <Sparkles className={`w-4 h-4 ${selectedCategory === 'all' ? 'text-red-600' : 'text-gray-700'}`} />
          </div>
          <span
            className={`text-[11px] font-bold text-center leading-tight truncate w-full ${
              selectedCategory === 'all' ? 'text-red-700' : 'text-gray-800'
            }`}
          >
            All Items
          </span>
          <span className={`text-[10px] mt-0.5 ${selectedCategory === 'all' ? 'text-red-500' : 'text-gray-400'}`}>
            Catalog
          </span>
        </button>

        {/* Dynamic Category Items */}
        {categoryList.map((cat) => {
          const isSelected = selectedCategory.toLowerCase() === cat.name.toLowerCase();
          return (
            <CategoryButton
              key={cat.id}
              cat={cat}
              isSelected={isSelected}
              onClick={handleCategoryClick}
            />
          );
        })}
      </div>
    </div>
  );
};
export default CategoryGrid;
