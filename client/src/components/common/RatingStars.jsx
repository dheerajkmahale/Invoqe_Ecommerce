import React from 'react';
import { Star } from 'lucide-react';

const RatingStars = ({ rating = 0, numReviews, size = 'w-4 h-4', showNumber = true }) => {
  const numericRating = Number(rating) || 0;

  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = numericRating >= star;
          const isHalf = !isFilled && numericRating >= star - 0.5;

          return (
            <div key={star} className="relative">
              <Star
                className={`${size} ${
                  isFilled
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
              />
              {isHalf && (
                <div className="absolute top-0 left-0 w-1/2 overflow-hidden">
                  <Star className={`${size} text-amber-400 fill-amber-400`} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showNumber && (
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {numericRating.toFixed(1)}
        </span>
      )}

      {numReviews !== undefined && (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          ({numReviews.toLocaleString()})
        </span>
      )}
    </div>
  );
};

export default RatingStars;

