import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import RatingStars from '../common/RatingStars';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatCurrency, calculateDiscount } from '../../utils/formatters';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  if (!product) return null;

  const id = product._id || product.id;
  const isWishlisted = isInWishlist(id);

  // Normalize pricing: in DB, `price` is current selling price, `originalPrice` is higher original price
  const currentPrice = product.price ?? product.salePrice ?? 0;
  const originalPrice = product.originalPrice || (product.salePrice ? product.price : 0);
  const discount = calculateDiscount(originalPrice, currentPrice);

  const isOutOfStock = product.stock <= 0;
  const title = product.name || product.title || 'Product';

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, 1);
  };

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-xl hover:border-indigo-100 transition-all duration-300 flex flex-col justify-between overflow-hidden">
      {/* Top Media Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
        <Link to={`/product/${id}`} className="block w-full h-full">
          <img
            src={product.thumbnail || product.images?.[0]}
            alt={title}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </Link>

        {/* Badges Overlay */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10 pointer-events-none">
          {product.badge && (
            <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-indigo-600 text-white shadow-md">
              {product.badge}
            </span>
          )}
          {discount > 0 && !product.badge && (
            <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-600 text-white shadow-md">
              {discount}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          onClick={handleToggleWishlist}
          title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-label="Toggle Wishlist"
          className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur-md transition-all z-10 shadow-xs ${
            isWishlisted
              ? 'bg-rose-50 text-rose-500 hover:bg-rose-100'
              : 'bg-white/90 text-slate-600 hover:text-rose-500 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-500' : ''}`} />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span className="font-semibold uppercase tracking-wider text-indigo-600">
              {product.brand || 'Invoqe'}
            </span>
            <span className="capitalize">{product.categoryName || product.categorySlug || product.category}</span>
          </div>

          {/* Product Title */}
          <Link to={`/product/${id}`} className="block">
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2 mb-2 leading-snug">
              {title}
            </h3>
          </Link>

          {/* Rating */}
          <div className="mb-3">
            <RatingStars rating={product.rating} numReviews={product.numReviews} size="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Price & Actions */}
        <div className="pt-2 border-t border-slate-100 mt-2">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-lg sm:text-xl font-bold text-slate-900">
              {formatCurrency(currentPrice)}
            </span>
            {originalPrice > currentPrice && (
              <>
                <span className="text-xs sm:text-sm text-slate-400 line-through">
                  {formatCurrency(originalPrice)}
                </span>
                <span className="text-xs font-semibold text-emerald-600">
                  {discount}% off
                </span>
              </>
            )}
          </div>

          {/* Action Button */}
          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 ${
              isOutOfStock
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-slate-900 text-white hover:bg-indigo-600 active:scale-[0.98] shadow-xs hover:shadow-indigo-500/20'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
