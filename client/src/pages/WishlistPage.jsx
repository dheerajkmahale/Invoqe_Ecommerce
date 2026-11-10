import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, ArrowRight, Loader2 } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import RatingStars from '../components/common/RatingStars';
import EmptyState from '../components/common/EmptyState';
import { formatCurrency, calculateDiscount } from '../utils/formatters';
import toast from 'react-hot-toast';

const WishlistPage = () => {
  const { wishlistItems, loading, removeFromWishlist, wishlistCount } = useWishlist();
  const { addToCart } = useCart();

  const handleMoveToCart = (product) => {
    const title = product.name || product.title || 'Product';
    addToCart(product, 1);
    removeFromWishlist(product._id || product.id);
    toast.success(`Moved "${title}" to your cart!`);
  };

  if (loading && wishlistItems.length === 0) {
    return (
      <div className="bg-slate-50 min-h-screen py-16 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Loading your wishlist...</p>
        </div>
      </div>
    );
  }

  if (wishlistCount === 0) {
    return (
      <div className="bg-slate-50 min-h-screen py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <EmptyState
            icon={Heart}
            title="Your Wishlist is Empty"
            description="Explore our catalog and click the heart icon on any product to save it for later."
            actionLabel="Discover Products"
            actionLink="/products"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Saved Wishlist
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {wishlistCount} {wishlistCount === 1 ? 'saved item' : 'saved items'}
            </p>
          </div>

          <Link
            to="/products"
            className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        {/* Wishlist Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlistItems.map((product) => {
            const id = product._id || product.id;
            const title = product.name || product.title || 'Product';
            const currentPrice = product.price ?? product.salePrice ?? 0;
            const originalPrice = product.originalPrice || 0;
            const discount = calculateDiscount(originalPrice, currentPrice);
            const isOutOfStock = product.stock <= 0;
            const thumbnail = product.thumbnail || product.images?.[0] || '';

            return (
              <div
                key={id}
                className="group relative bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden"
              >
                {/* Image */}
                <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                  <Link to={`/product/${id}`} className="block w-full h-full">
                    <img
                      src={thumbnail}
                      alt={title}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>

                  {/* Remove Button */}
                  <button
                    onClick={() => removeFromWishlist(id)}
                    title="Remove from wishlist"
                    className="absolute top-3 right-3 p-2 rounded-xl bg-white/90 hover:bg-rose-50 text-slate-400 hover:text-rose-600 shadow-sm backdrop-blur transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {discount > 0 && (
                    <span className="absolute top-3 left-3 px-2 py-0.5 text-xs font-bold rounded-lg bg-rose-600 text-white shadow-md">
                      {discount}% OFF
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      {product.brand || 'Invoqe'}
                    </span>
                    <Link to={`/product/${id}`} className="block">
                      <h3 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-600 transition line-clamp-2 mb-2">
                        {title}
                      </h3>
                    </Link>
                    <RatingStars rating={product.rating || 4.5} numReviews={product.numReviews || 0} size="w-3.5 h-3.5" />
                  </div>

                  <div className="pt-3 border-t border-slate-100 mt-3">
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-lg font-bold text-slate-900">
                        {formatCurrency(currentPrice)}
                      </span>
                      {originalPrice > currentPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          {formatCurrency(originalPrice)}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleMoveToCart(product)}
                      disabled={isOutOfStock}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                        isOutOfStock
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm active:scale-95'
                      }`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>{isOutOfStock ? 'Out of Stock' : 'Move to Cart'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WishlistPage;
