import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Filter,
  SlidersHorizontal,
  X,
  Search,
  Check,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Tag,
} from 'lucide-react';
import ProductCard from '../components/product/ProductCard';
import ProductSkeleton from '../components/common/ProductSkeleton';
import EmptyState from '../components/common/EmptyState';
import { productService } from '../services/productService';
import { categoryService } from '../services/categoryService';
import { formatCurrency } from '../utils/formatters';

const ProductListingPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial filters from URL query parameters
  const urlSearch = searchParams.get('search') || '';
  const urlCategory = searchParams.get('category') || 'all';
  const urlBrand = searchParams.get('brand') || '';
  const urlMinPrice = searchParams.get('minPrice') || '';
  const urlMaxPrice = searchParams.get('maxPrice') || '';
  const urlRating = searchParams.get('rating') || '0';
  const urlInStock = searchParams.get('inStock') === 'true';
  const urlSort = searchParams.get('sort') || 'featured';
  const urlPage = parseInt(searchParams.get('page'), 10) || 1;

  // State
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [availableBrands, setAvailableBrands] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Local filter inputs
  const [searchInput, setSearchInput] = useState(urlSearch);
  const [selectedMaxPrice, setSelectedMaxPrice] = useState(urlMaxPrice || 150000);

  // Sync search input if URL changes
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Fetch departments from MongoDB on mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await categoryService.getCategories();
        if (res?.data?.categories) {
          setCategories(res.data.categories);
        }
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // Update URL helper (resets page to 1 when changing filters)
  const updateUrlParams = useCallback(
    (newParams, resetPage = true) => {
      const current = Object.fromEntries(searchParams.entries());
      const updated = { ...current, ...newParams };

      if (resetPage) {
        updated.page = '1';
      }

      // Remove empty or default keys to keep URL clean
      Object.keys(updated).forEach((key) => {
        if (
          updated[key] === '' ||
          updated[key] === null ||
          updated[key] === undefined ||
          (key === 'category' && updated[key] === 'all') ||
          (key === 'rating' && updated[key] === '0') ||
          (key === 'inStock' && updated[key] === 'false') ||
          (key === 'sort' && updated[key] === 'featured') ||
          (key === 'page' && updated[key] === '1')
        ) {
          delete updated[key];
        }
      });

      setSearchParams(updated);
    },
    [searchParams, setSearchParams]
  );

  // Fetch products from MongoDB backend based on URL query
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const params = {
        page: urlPage,
        limit: 12,
      };

      if (urlSearch) params.search = urlSearch;
      if (urlCategory && urlCategory !== 'all') params.category = urlCategory;
      if (urlBrand) params.brand = urlBrand;
      if (urlMinPrice) params.minPrice = urlMinPrice;
      if (urlMaxPrice) params.maxPrice = urlMaxPrice;
      if (urlRating && urlRating !== '0') params.rating = urlRating;
      if (urlInStock) params.inStock = 'true';
      if (urlSort && urlSort !== 'featured') params.sort = urlSort;

      const res = await productService.getProducts(params);

      if (res?.data?.products) {
        setProducts(res.data.products);
        setTotal(res.total || res.data.products.length);
        setTotalPages(res.pages || 1);
        if (res.availableBrands?.length > 0) {
          setAvailableBrands(res.availableBrands);
        }
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to fetch products from server');
    } finally {
      setLoading(false);
    }
  }, [
    urlPage,
    urlSearch,
    urlCategory,
    urlBrand,
    urlMinPrice,
    urlMaxPrice,
    urlRating,
    urlInStock,
    urlSort,
  ]);

  useEffect(() => {
    fetchProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [fetchProducts]);

  // Handle Search Submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateUrlParams({ search: searchInput.trim() });
  };

  // Handle Reset All Filters
  const handleResetFilters = () => {
    setSearchInput('');
    setSelectedMaxPrice(150000);
    setSearchParams({});
  };

  // Handle Brand Toggle
  const handleBrandToggle = (brand) => {
    const currentBrands = urlBrand ? urlBrand.split(',').filter(Boolean) : [];
    let updated;
    if (currentBrands.includes(brand)) {
      updated = currentBrands.filter((b) => b !== brand);
    } else {
      updated = [...currentBrands, brand];
    }
    updateUrlParams({ brand: updated.join(',') });
  };

  const hasActiveFilters =
    urlSearch !== '' ||
    urlCategory !== 'all' ||
    urlBrand !== '' ||
    urlMaxPrice !== '' ||
    urlRating !== '0' ||
    urlInStock;

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Controls Bar */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight capitalize">
              {urlCategory !== 'all'
                ? categories.find((c) => c.slug === urlCategory)?.name || urlCategory
                : 'All Products Catalog'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Showing {products.length} of {total} products
              {urlSearch && <span> matching &ldquo;{urlSearch}&rdquo;</span>}
            </p>
          </div>

          {/* Controls: Search, Mobile Filters Trigger & Sort */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Inline Search Input */}
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <input
                type="text"
                placeholder="Filter by keyword..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-8 pr-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-600 w-44 sm:w-52 shadow-xs"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    updateUrlParams({ search: '' });
                  }}
                  className="absolute right-2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {/* Mobile Filter Button */}
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="lg:hidden px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <Filter className="w-3.5 h-3.5 text-indigo-600" />
              <span>Filters</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              )}
            </button>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-xs text-slate-400 font-medium whitespace-nowrap">
                Sort:
              </span>
              <select
                value={urlSort}
                onChange={(e) => updateUrlParams({ sort: e.target.value })}
                className="text-xs sm:text-sm text-slate-900 font-semibold bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="featured">Featured Picks</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="popular">Most Popular</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Chips Bar */}
        {hasActiveFilters && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Applied filters:</span>

            {urlSearch && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Keyword: &quot;{urlSearch}&quot;
                <button onClick={() => updateUrlParams({ search: '' })} aria-label="Clear keyword">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}

            {urlCategory !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Dept: {categories.find((c) => c.slug === urlCategory)?.name || urlCategory}
                <button onClick={() => updateUrlParams({ category: 'all' })} aria-label="Clear category">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}

            {urlBrand && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Brands: {urlBrand}
                <button onClick={() => updateUrlParams({ brand: '' })} aria-label="Clear brands">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}

            {urlMaxPrice && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                Max {formatCurrency(urlMaxPrice)}
                <button onClick={() => updateUrlParams({ maxPrice: '' })} aria-label="Clear max price">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}

            {urlRating !== '0' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {urlRating}★ & above
                <button onClick={() => updateUrlParams({ rating: '0' })} aria-label="Clear rating">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}

            {urlInStock && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                In Stock Only
                <button onClick={() => updateUrlParams({ inStock: 'false' })} aria-label="Clear in stock">
                  <X className="w-3.5 h-3.5 hover:text-indigo-900" />
                </button>
              </span>
            )}

            <button
              onClick={handleResetFilters}
              className="text-xs font-bold text-rose-600 hover:text-rose-800 underline ml-2"
            >
              Reset All
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={fetchProducts}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px]"
            >
              Retry
            </button>
          </div>
        )}

        {/* Main Grid: Sidebar Filters + Products */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-1 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs sticky top-28 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                  <span>Filter Products</span>
                </div>
                {hasActiveFilters && (
                  <button
                    onClick={handleResetFilters}
                    className="text-xs text-rose-600 hover:text-rose-800 font-semibold flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
              </div>

              {/* Department Filter */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  Department
                </h4>
                <div className="space-y-1">
                  <button
                    onClick={() => updateUrlParams({ category: 'all' })}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition ${
                      urlCategory === 'all'
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>All Departments</span>
                    {urlCategory === 'all' && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                  </button>

                  {categories.map((cat) => (
                    <button
                      key={cat._id || cat.slug}
                      onClick={() => updateUrlParams({ category: cat.slug })}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition ${
                        urlCategory === cat.slug
                          ? 'bg-indigo-50 text-indigo-700 font-bold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {urlCategory === cat.slug && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Filter */}
              <div className="pt-6 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Max Price
                  </h4>
                  <span className="text-xs font-bold text-indigo-600">
                    {formatCurrency(selectedMaxPrice)}
                  </span>
                </div>
                <input
                  type="range"
                  min="2000"
                  max="150000"
                  step="2000"
                  value={selectedMaxPrice}
                  onChange={(e) => setSelectedMaxPrice(Number(e.target.value))}
                  onMouseUp={() => updateUrlParams({ maxPrice: selectedMaxPrice })}
                  onTouchEnd={() => updateUrlParams({ maxPrice: selectedMaxPrice })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>₹2,000</span>
                  <span>₹1,50,000</span>
                </div>
              </div>

              {/* Brand Filter */}
              {availableBrands.length > 0 && (
                <div className="pt-6 border-t border-slate-100">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Brand
                  </h4>
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 text-xs">
                    {availableBrands.map((brand) => {
                      const isSelected = urlBrand.split(',').includes(brand);
                      return (
                        <label
                          key={brand}
                          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleBrandToggle(brand)}
                            className="rounded text-indigo-600 accent-indigo-600 w-3.5 h-3.5"
                          />
                          <span>{brand}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Rating Filter */}
              <div className="pt-6 border-t border-slate-100">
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
                        checked={Number(urlRating) === star}
                        onChange={() => updateUrlParams({ rating: star === 0 ? '0' : String(star) })}
                        className="accent-indigo-600"
                      />
                      <span>{star === 0 ? 'All Ratings' : `${star}★ & above`}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* In-Stock Toggle */}
              <div className="pt-6 border-t border-slate-100">
                <label className="flex items-center justify-between cursor-pointer text-xs font-semibold text-slate-700">
                  <span>Exclude Out of Stock</span>
                  <input
                    type="checkbox"
                    checked={urlInStock}
                    onChange={(e) => updateUrlParams({ inStock: String(e.target.checked) })}
                    className="w-4 h-4 rounded text-indigo-600 accent-indigo-600 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </aside>

          {/* Product Grid Area */}
          <div className="lg:col-span-3 space-y-8">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                <ProductSkeleton count={6} />
              </div>
            ) : products.length > 0 ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {products.map((product) => (
                    <ProductCard key={product._id || product.id} product={product} />
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="pt-8 border-t border-slate-200 flex items-center justify-between">
                    <button
                      onClick={() => updateUrlParams({ page: String(urlPage - 1) }, false)}
                      disabled={urlPage <= 1}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-40 hover:bg-slate-50 transition flex items-center gap-1"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: totalPages }).map((_, idx) => {
                        const pageNum = idx + 1;
                        const isActive = pageNum === urlPage;

                        return (
                          <button
                            key={pageNum}
                            onClick={() => updateUrlParams({ page: String(pageNum) }, false)}
                            className={`w-8 h-8 rounded-xl text-xs font-bold transition ${
                              isActive
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => updateUrlParams({ page: String(urlPage + 1) }, false)}
                      disabled={urlPage >= totalPages}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-40 hover:bg-slate-50 transition flex items-center gap-1"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <EmptyState
                icon={Search}
                title="No products matched your criteria"
                description="Try loosening your filters, adjusting the price slider, or searching for a different keyword."
                actionLabel="Clear All Filters"
                onAction={handleResetFilters}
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
                <h3 className="font-bold text-slate-900 text-base">Filters</h3>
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
                  <button
                    onClick={() => updateUrlParams({ category: 'all' })}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between ${
                      urlCategory === 'all'
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : 'text-slate-600'
                    }`}
                  >
                    <span>All Departments</span>
                    {urlCategory === 'all' && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                  </button>

                  {categories.map((cat) => (
                    <button
                      key={cat._id || cat.slug}
                      onClick={() => updateUrlParams({ category: cat.slug })}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between ${
                        urlCategory === cat.slug
                          ? 'bg-indigo-50 text-indigo-700 font-bold'
                          : 'text-slate-600'
                      }`}
                    >
                      <span>{cat.name}</span>
                      {urlCategory === cat.slug && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price */}
              <div className="mb-6">
                <div className="flex justify-between text-xs font-semibold mb-2">
                  <span className="text-slate-500">Max Price:</span>
                  <span className="text-indigo-600">{formatCurrency(selectedMaxPrice)}</span>
                </div>
                <input
                  type="range"
                  min="2000"
                  max="150000"
                  step="2000"
                  value={selectedMaxPrice}
                  onChange={(e) => setSelectedMaxPrice(Number(e.target.value))}
                  onMouseUp={() => updateUrlParams({ maxPrice: selectedMaxPrice })}
                  className="w-full accent-indigo-600"
                />
              </div>

              {/* In Stock */}
              <div className="mb-6">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>Exclude Out of Stock</span>
                  <input
                    type="checkbox"
                    checked={urlInStock}
                    onChange={(e) => updateUrlParams({ inStock: String(e.target.checked) })}
                    className="accent-indigo-600 w-4 h-4"
                  />
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-3">
              <button
                onClick={handleResetFilters}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                Reset
              </button>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Apply ({total})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductListingPage;
