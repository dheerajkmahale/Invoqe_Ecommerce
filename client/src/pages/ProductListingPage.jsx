import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Filter,
  SlidersHorizontal,
  X,
  Search,
  Check,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import ProductCard from '../components/product/ProductCard';
import ProductSkeleton from '../components/common/ProductSkeleton';
import EmptyState from '../components/common/EmptyState';
import { MOCK_PRODUCTS, CATEGORIES } from '../utils/mockProducts';
import { formatCurrency } from '../utils/formatters';

const ProductListingPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategory = searchParams.get('category') || 'all';
  const urlSearch = searchParams.get('search') || '';

  const [searchTerm, setSearchTerm] = useState(urlSearch);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [maxPrice, setMaxPrice] = useState(150000);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Sync state if URL changes
  useEffect(() => {
    setSelectedCategory(urlCategory);
    setSearchTerm(urlSearch);
  }, [urlCategory, urlSearch]);

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      setLoading(false);
    }, 200);
    return () => clearTimeout(timer);
  }, [selectedCategory, searchTerm, maxPrice, minRating, inStockOnly, sortBy]);

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setMaxPrice(150000);
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('featured');
    setSearchParams({});
  };

  // Filter and sort computation
  const filteredProducts = useMemo(() => {
    return MOCK_PRODUCTS.filter((product) => {
      // 1. Search Query
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesTitle = product.title.toLowerCase().includes(query);
        const matchesBrand = product.brand?.toLowerCase().includes(query);
        const matchesCat = product.categoryName?.toLowerCase().includes(query);
        if (!matchesTitle && !matchesBrand && !matchesCat) return false;
      }

      // 2. Category
      if (selectedCategory && selectedCategory !== 'all') {
        if (product.category !== selectedCategory) return false;
      }

      // 3. Price
      const activePrice = product.salePrice ?? product.price;
      if (activePrice > maxPrice) return false;

      // 4. Rating
      if (minRating > 0 && product.rating < minRating) return false;

      // 5. In Stock Only
      if (inStockOnly && product.stock <= 0) return false;

      return true;
    }).sort((a, b) => {
      const priceA = a.salePrice ?? a.price;
      const priceB = b.salePrice ?? b.price;

      if (sortBy === 'price-low') return priceA - priceB;
      if (sortBy === 'price-high') return priceB - priceA;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'popular') return b.numReviews - a.numReviews;
      return 0; // featured/default
    });
  }, [searchTerm, selectedCategory, maxPrice, minRating, inStockOnly, sortBy]);

  const hasActiveFilters =
    searchTerm !== '' ||
    selectedCategory !== 'all' ||
    maxPrice < 150000 ||
    minRating > 0 ||
    inStockOnly;

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Title & Breadcrumb */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {selectedCategory !== 'all'
                ? CATEGORIES.find((c) => c.id === selectedCategory)?.name || 'Products'
                : 'All Products'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Showing {filteredProducts.length} items{' '}
              {searchTerm && <span>for &ldquo;{searchTerm}&rdquo;</span>}
            </p>
          </div>

          {/* Controls: Mobile Filter Trigger & Sort Dropdown */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold flex items-center gap-2 shadow-xs"
            >
              <Filter className="w-4 h-4 text-indigo-600" />
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              )}
            </button>

            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">
                Sort by:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs sm:text-sm text-slate-900 font-semibold bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured Picks</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Badges */}
        {hasActiveFilters && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 font-medium">Active filters:</span>
            {searchTerm && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Keyword: &quot;{searchTerm}&quot;
                <button onClick={() => setSearchTerm('')} aria-label="Clear search">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}
            {selectedCategory !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Dept: {CATEGORIES.find((c) => c.id === selectedCategory)?.name}
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchParams({});
                  }}
                  aria-label="Clear category"
                >
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}
            {maxPrice < 150000 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Under {formatCurrency(maxPrice)}
                <button onClick={() => setMaxPrice(150000)} aria-label="Reset price">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}
            {minRating > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {minRating}★ & above
                <button onClick={() => setMinRating(0)} aria-label="Reset rating">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}
            {inStockOnly && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                In Stock Only
                <button onClick={() => setInStockOnly(false)} aria-label="Reset in stock">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}
            <button
              onClick={resetFilters}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 underline ml-2"
            >
              Reset All
            </button>
          </div>
        )}

        {/* Main Grid: Sidebar Filters + Products */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs sticky top-28">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                  <span>Filter Products</span>
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Category Filter */}
              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Department
                </h4>
                <div className="space-y-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        if (cat.id === 'all') {
                          searchParams.delete('category');
                        } else {
                          searchParams.set('category', cat.id);
                        }
                        setSearchParams(searchParams);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between transition ${
                        selectedCategory === cat.id
                          ? 'bg-indigo-50 text-indigo-700 font-bold'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {selectedCategory === cat.id && (
                        <Check className="w-4 h-4 text-indigo-600" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Filter */}
              <div className="mb-6 pt-6 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Max Price
                  </h4>
                  <span className="text-xs font-bold text-indigo-600">
                    {formatCurrency(maxPrice)}
                  </span>
                </div>
                <input
                  type="range"
                  min="2000"
                  max="150000"
                  step="2000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>₹2,000</span>
                  <span>₹1,50,000</span>
                </div>
              </div>

              {/* Rating Filter */}
              <div className="mb-6 pt-6 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Customer Rating
                </h4>
                <div className="space-y-2">
                  {[4, 3, 0].map((star) => (
                    <label
                      key={star}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-indigo-600"
                    >
                      <input
                        type="radio"
                        name="ratingFilter"
                        checked={minRating === star}
                        onChange={() => setMinRating(star)}
                        className="accent-indigo-600"
                      />
                      <span>{star === 0 ? 'All Ratings' : `${star}★ & above`}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* In-Stock Toggle */}
              <div className="pt-6 border-t border-slate-100">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-slate-700">
                    Exclude Out of Stock
                  </span>
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 accent-indigo-600 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </aside>

          {/* Product Grid Area */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                <ProductSkeleton count={6} />
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id || product._id} product={product} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Search}
                title="No products matched your criteria"
                description="Try loosening your filters, adjusting the price slider, or searching for a different keyword."
                actionLabel="Clear All Filters"
                onAction={resetFilters}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer Modal */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative ml-auto w-full max-w-xs bg-white h-full p-6 shadow-2xl flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                <h3 className="font-bold text-slate-900 text-lg">Filters</h3>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Department */}
              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-3">
                  Department
                </h4>
                <div className="space-y-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setSelectedCategory(cat.id);
                        if (cat.id === 'all') {
                          searchParams.delete('category');
                        } else {
                          searchParams.set('category', cat.id);
                        }
                        setSearchParams(searchParams);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between ${
                        selectedCategory === cat.id
                          ? 'bg-indigo-50 text-indigo-700 font-bold'
                          : 'text-slate-600'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {selectedCategory === cat.id && <Check className="w-4 h-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div className="mb-6">
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-500">Max Price:</span>
                  <span className="text-indigo-600">{formatCurrency(maxPrice)}</span>
                </div>
                <input
                  type="range"
                  min="2000"
                  max="150000"
                  step="2000"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* In Stock */}
              <div className="mb-6">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>Exclude Out of Stock</span>
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="accent-indigo-600 w-4 h-4"
                  />
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-3">
              <button
                onClick={resetFilters}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Reset
              </button>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Apply ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductListingPage;

