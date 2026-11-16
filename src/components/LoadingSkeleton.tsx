import React from 'react';

interface LoadingSkeletonProps {
  type?: 'full' | 'grid' | 'inline';
  count?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({ type = 'grid', count = 8 }) => {
  if (type === 'full') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 bg-white">
        <div className="relative flex flex-col items-center">
          {/* Brand Emblem with pulse */}
          <div className="relative flex items-center justify-center w-16 h-16 rounded-2xl bg-black text-white font-extrabold text-2xl tracking-tighter shadow-xl animate-pulse">
            <span>SM</span>
            <div className="absolute -bottom-1 w-6 h-1 bg-red-500 rounded-full"></div>
          </div>

          <div className="mt-5 text-center">
            <h2 className="text-xl font-extrabold tracking-tight text-gray-950 flex items-center justify-center">
              <span>SF Crockery</span>
              <span className="text-red-600 ml-0.5">.pk</span>
            </h2>
            <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-semibold">
              Preparing Kitchen & Dining Collection...
            </p>
          </div>

          {/* Smooth progress bar */}
          <div className="w-48 h-1 bg-gray-100 rounded-full mt-6 overflow-hidden">
            <div className="h-full bg-red-600 rounded-full animate-indeterminate"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="bg-white border border-gray-100 rounded-lg p-3 space-y-3">
          <div className="w-full aspect-square bg-gray-100 rounded-md"></div>
          <div className="space-y-1.5 pt-1">
            <div className="h-3.5 bg-gray-100 rounded w-5/6"></div>
            <div className="h-3 bg-gray-100 rounded w-1/2"></div>
          </div>
          <div className="pt-2 flex items-center justify-between">
            <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            <div className="w-7 h-7 bg-gray-100 rounded-full"></div>
          </div>
        </div>
      ))}
    </div>
  );
};
