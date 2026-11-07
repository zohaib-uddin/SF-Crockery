import React from 'react';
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
  CupSoda
} from 'lucide-react';
import { CATEGORIES } from '../data/dummyData.ts';
import { useStore } from '../store/useStore.ts';

// Lucide icon mapping for categories
const categoryIcons = {
  'Cookware': CookingPot,
  'Kitchen Tools': Utensils,
  'Food Storage': Box,
  'Kitchen Storage & Org': Layers,
  'Dining & Serverware': Coffee,
  'Trays & Servings': Maximize2,
  'Glassware': Wine,
  'Bakeware': Disc,
  'Knife & Accessories': Scissors,
  'Sink Accessories': Droplets,
  'Accessories': Sparkles,
  'Tea Accessories': CupSoda
};

export const CategoryGrid = () => {
  const { selectedCategory, setSelectedCategory, categories } = useStore();
  const categoryList = categories && categories.length > 0 ? categories : CATEGORIES;

  const handleCategoryClick = (catName) => {
    if (selectedCategory.toLowerCase() === catName.toLowerCase()) {
      setSelectedCategory('all');
    } else {
      setSelectedCategory(catName);
    }
  };

  return (
    <div className="w-full mb-8">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
          Browse Categories
        </h2>
        {selectedCategory !== 'all' && (
          <button
            onClick={() => setSelectedCategory('all')}
            className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline transition-colors cursor-pointer"
          >
            Clear Filter (Show All)
          </button>
        )}
      </div>

      {/* Responsive Container: Horizontally scrollable flex on mobile (overflow-x-auto snap-x), clean grid on desktop */}
      <div className="flex overflow-x-auto snap-x snap-mandatory lg:grid lg:grid-cols-6 xl:grid-cols-11 gap-3 sm:gap-4 pb-2 no-scrollbar">
        {/* All Products Item */}
        <button
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 snap-start flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-200 cursor-pointer w-22 sm:w-24 lg:w-auto ${
            selectedCategory === 'all'
              ? 'bg-red-50 text-red-600 ring-2 ring-red-600 ring-offset-2'
              : 'bg-gray-50 hover:bg-gray-100 text-gray-700 hover:text-black'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-white border border-gray-200 shadow-2xs flex items-center justify-center mb-2 transition-transform duration-200 group-hover:scale-105">
            <Sparkles className={`w-5 h-5 ${selectedCategory === 'all' ? 'text-red-600' : 'text-gray-700'}`} />
          </div>
          <span className="text-[11px] font-bold text-center leading-tight truncate w-full">
            All Items
          </span>
          <span className="text-[10px] text-gray-400 mt-0.5">Catalog</span>
        </button>

        {/* Dynamic Category Items */}
        {categoryList.map((cat) => {
          const isSelected = selectedCategory.toLowerCase() === cat.name.toLowerCase();
          const IconComponent = categoryIcons[cat.name] || categoryIcons[cat.shortName] || Utensils;
          const displayImage = cat.image_url || cat.imageUrl;

          return (
            <button
              key={cat.id}
              onClick={() => handleCategoryClick(cat.name)}
              className={`group shrink-0 snap-start flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-200 cursor-pointer w-22 sm:w-24 lg:w-auto ${
                isSelected
                  ? 'bg-red-50 text-red-600 ring-2 ring-red-600 ring-offset-2'
                  : 'bg-gray-50 hover:bg-gray-100 text-gray-700 hover:text-black'
              }`}
            >
              {/* Category Thumbnail / Icon Avatar */}
              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-gray-200 bg-white shadow-2xs flex items-center justify-center mb-2 transition-transform duration-200 group-hover:scale-110">
                {displayImage ? (
                  <img
                    src={displayImage}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover rounded-full"
                    onError={(e) => {
                      // Fallback to icon if image fails
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : null}
                <div className="absolute inset-0 flex items-center justify-center bg-white/10 group-hover:bg-transparent">
                  <IconComponent className={`w-5 h-5 ${isSelected ? 'text-red-600' : 'text-gray-700'}`} />
                </div>
              </div>

              {/* Category Label */}
              <span className={`text-[11px] font-semibold text-center leading-tight line-clamp-2 w-full transition-colors ${
                isSelected ? 'text-red-600 font-bold' : 'text-gray-800'
              }`}>
                {cat.shortName || cat.name}
              </span>

              {/* Count */}
              <span className="text-[10px] text-gray-400 mt-0.5 tabular-nums">
                ({cat.count})
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
export default CategoryGrid;
