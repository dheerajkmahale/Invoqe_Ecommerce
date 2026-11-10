import React from 'react';

const ProductSkeleton = ({ count = 4 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-slate-100 p-4 shadow-sm animate-pulse flex flex-col justify-between"
        >
          <div>
            {/* Image Placeholder */}
            <div className="w-full aspect-square rounded-xl bg-slate-200 mb-4" />

            {/* Tag & Rating */}
            <div className="flex items-center justify-between mb-2">
              <div className="h-3 w-16 bg-slate-200 rounded" />
              <div className="h-3 w-12 bg-slate-200 rounded" />
            </div>

            {/* Title */}
            <div className="h-4 w-full bg-slate-200 rounded mb-2" />
            <div className="h-4 w-3/4 bg-slate-200 rounded mb-4" />
          </div>

          <div>
            {/* Price */}
            <div className="flex items-baseline gap-2 mb-4">
              <div className="h-6 w-24 bg-slate-200 rounded" />
              <div className="h-4 w-16 bg-slate-200 rounded" />
            </div>

            {/* Button */}
            <div className="h-10 w-full bg-slate-200 rounded-xl" />
          </div>
        </div>
      ))}
    </>
  );
};

export default ProductSkeleton;

