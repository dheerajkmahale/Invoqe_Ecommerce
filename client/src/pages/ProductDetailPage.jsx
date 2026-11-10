import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  ShoppingCart,
  Zap,
  Truck,
  ShieldCheck,
  RefreshCw,
  Star,
  Check,
  ChevronRight,
  Share2,
} from 'lucide-react';
import RatingStars from '../components/common/RatingStars';
import ProductCard from '../components/product/ProductCard';
import EmptyState from '../components/common/EmptyState';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { MOCK_PRODUCTS } from '../utils/mockProducts';
import { formatCurrency, calculateDiscount } from '../utils/formatters';
import toast from 'react-hot-toast';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setLoading(true);

    const found = MOCK_PRODUCTS.find((p) => (p.id || p._id) === id);
    if (found) {
      setProduct(found);
      setSelectedImage(found.thumbnail || found.images?.[0] || '');
      setQuantity(1);
    } else {
      setProduct(null);
    }
    setLoading(false);
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="aspect-square bg-slate-200 rounded-3xl" />
          <div className="space-y-4">
            <div className="h-8 bg-slate-200 rounded w-3/4" />
            <div className="h-6 bg-slate-200 rounded w-1/4" />
            <div className="h-24 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <EmptyState
          title="Product Not Found"
          description="The product you are looking for may have been moved or is no longer in catalog."
          actionLabel="Browse All Products"
          actionLink="/products"
        />
      </div>
    );
  }

  const isWishlisted = isInWishlist(product.id || product._id);
  const discount = calculateDiscount(product.price, product.salePrice);
  const isOutOfStock = product.stock <= 0;
  const maxStock = product.stock || 10;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity);
    navigate('/cart');
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Product link copied to clipboard!');
    }
  };

  // Related products
  const relatedProducts = MOCK_PRODUCTS.filter(
    (p) => p.category === product.category && (p.id || p._id) !== (product.id || product._id)
  ).slice(0, 4);

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center space-x-2 text-xs sm:text-sm text-slate-500 mb-6 truncate">
          <Link to="/" className="hover:text-indigo-600">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <Link
            to={`/products?category=${product.category}`}
            className="hover:text-indigo-600 capitalize"
          >
            {product.categoryName || product.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          <span className="text-slate-900 font-medium truncate">{product.title}</span>
        </nav>

        {/* Main Product Showcase Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 shadow-sm mb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            {/* Left Column: Image Gallery */}
            <div className="lg:col-span-6 space-y-4">
              {/* Primary Image Stage */}
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center group">
                <img
                  src={selectedImage}
                  alt={product.title}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-500"
                />

                {/* Badges */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  {product.badge && (
                    <span className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold text-xs shadow-md">
                      {product.badge}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-xs shadow-md">
                      {discount}% OFF
                    </span>
                  )}
                </div>

                {/* Floating Share Button */}
                <button
                  onClick={handleShare}
                  aria-label="Share product"
                  className="absolute top-4 right-4 p-2.5 rounded-xl bg-white/90 backdrop-blur shadow-sm text-slate-600 hover:text-indigo-600 hover:bg-white transition"
                >
                  <Share2 className="w-4 h-4" />
                </button>
              </div>

              {/* Thumbnails Row */}
              {product.images && product.images.length > 1 && (
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(img)}
                      className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                        selectedImage === img
                          ? 'border-indigo-600 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 hover:border-slate-400 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.title} angle ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Details & Actions */}
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                {/* Brand & Category */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase font-extrabold tracking-widest text-indigo-600">
                    {product.brand}
                  </span>
                  <span className="text-xs text-slate-400 font-medium capitalize">
                    {product.categoryName || product.category}
                  </span>
                </div>

                {/* Title */}
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug mb-3">
                  {product.title}
                </h1>

                {/* Rating */}
                <div className="flex items-center gap-4 mb-6">
                  <RatingStars
                    rating={product.rating}
                    numReviews={product.numReviews}
                    size="w-4 h-4"
                  />
                  <span className="text-slate-300">|</span>
                  <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Verified Purchase Guarantee
                  </span>
                </div>

                {/* Price Box */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 mb-6">
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="text-3xl sm:text-4xl font-extrabold text-slate-900">
                      {formatCurrency(product.salePrice || product.price)}
                    </span>
                    {product.salePrice && product.price > product.salePrice && (
                      <>
                        <span className="text-base text-slate-400 line-through">
                          {formatCurrency(product.price)}
                        </span>
                        <span className="text-sm font-bold text-rose-600">
                          Save {formatCurrency(product.price - product.salePrice)} ({discount}% OFF)
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Inclusive of all taxes &bull; Free expedited delivery eligible
                  </p>
                </div>

                {/* Description */}
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  {product.description}
                </p>

                {/* Key Features */}
                {product.features && (
                  <div className="mb-6">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2.5">
                      Highlights & Specifications
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {product.features.map((feature, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Purchase Actions Container */}
              <div className="pt-6 border-t border-slate-100 space-y-4">
                {/* Quantity & Stock Status */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-slate-700">Quantity:</span>
                    <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                      <button
                        onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                        disabled={quantity <= 1 || isOutOfStock}
                        className="px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-40 transition font-bold"
                      >
                        -
                      </button>
                      <span className="px-4 py-1.5 text-xs font-bold text-slate-900 bg-white">
                        {quantity}
                      </span>
                      <button
                        onClick={() => setQuantity((prev) => Math.min(maxStock, prev + 1))}
                        disabled={quantity >= maxStock || isOutOfStock}
                        className="px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:opacity-40 transition font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    {isOutOfStock ? (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200">
                        Out of Stock
                      </span>
                    ) : product.stock < 5 ? (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        Only {product.stock} units left!
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        In Stock ({product.stock} available)
                      </span>
                    )}
                  </div>
                </div>

                {/* Buttons Row */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleAddToCart}
                    disabled={isOutOfStock}
                    className={`flex-1 py-3.5 px-6 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md ${
                      isOutOfStock
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-slate-900 hover:bg-slate-800 text-white active:scale-95'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </button>

                  <button
                    onClick={handleBuyNow}
                    disabled={isOutOfStock}
                    className={`flex-1 py-3.5 px-6 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-600/20 ${
                      isOutOfStock
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95'
                    }`}
                  >
                    <Zap className="w-4 h-4" />
                    <span>Buy Now</span>
                  </button>

                  <button
                    onClick={() => toggleWishlist(product)}
                    aria-label="Wishlist"
                    className={`p-3.5 rounded-2xl border transition-all flex items-center justify-center ${
                      isWishlisted
                        ? 'bg-rose-50 border-rose-200 text-rose-500'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-rose-500'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-rose-500' : ''}`} />
                  </button>
                </div>

                {/* Trust Badges */}
                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 text-center text-[11px] text-slate-500 font-medium">
                  <div className="flex flex-col items-center gap-1">
                    <Truck className="w-4 h-4 text-indigo-600" />
                    <span>Free Shipping</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <RefreshCw className="w-4 h-4 text-indigo-600" />
                    <span>7-Day Replacement</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    <span>1-Yr Warranty</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 shadow-sm mb-12">
          <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Customer Ratings & Reviews
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Based on {product.numReviews?.toLocaleString()} verified global ratings
              </p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-black text-slate-900">{product.rating}</span>
              <span className="text-sm text-slate-400"> / 5.0</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs text-slate-900">Rahul Sharma</span>
                <span className="text-[11px] text-slate-400">Verified Buyer &bull; 2 weeks ago</span>
              </div>
              <RatingStars rating={5} size="w-3.5 h-3.5" showNumber={false} />
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Absolute premium build quality! Arrived within 48 hours in original factory packaging. Highly satisfied with Invoqe&apos;s seamless ordering.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs text-slate-900">Priya Nair</span>
                <span className="text-[11px] text-slate-400">Verified Buyer &bull; 1 month ago</span>
              </div>
              <RatingStars rating={4.8} size="w-3.5 h-3.5" showNumber={false} />
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Exceeded my expectations. Excellent battery life and performance. Worth every rupee.
              </p>
            </div>
          </div>
        </section>

        {/* Related Products Grid */}
        {relatedProducts.length > 0 && (
          <section>
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mb-6">
              Customers Also Viewed
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id || p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ProductDetailPage;

