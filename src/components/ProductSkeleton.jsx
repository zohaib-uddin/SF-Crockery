import React from 'react';

export const ProductSkeleton = ({ count = 4 }) => {
  return (
    <>
      {[...Array(count)].map((_, idx) => (
        <div
          key={idx}
          className="bg-white border border-gray-200 rounded-lg overflow-hidden flex flex-col justify-between animate-pulse"
        >
          {/* Shimmer Image Area */}
          <div className="relative w-full aspect-square bg-gray-100 p-3 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-gray-200/80"></div>
          </div>

          {/* Shimmer Text & Price Content */}
          <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between space-y-3">
            <div className="space-y-2">
              <div className="h-3.5 bg-gray-200 rounded w-5/6"></div>
              <div className="h-3 bg-gray-150 rounded w-1/2"></div>
            </div>

            <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
              <div className="space-y-1">
                <div className="h-4 bg-gray-200 rounded w-16"></div>
                <div className="h-2.5 bg-gray-150 rounded w-12"></div>
              </div>
              <div className="w-8 h-8 rounded-full bg-gray-200"></div>
            </div>
          </div>
        </div>
      ))}
    </>
  );
};
export default ProductSkeleton;
