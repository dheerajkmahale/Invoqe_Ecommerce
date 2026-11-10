import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame, Sparkles, TrendingUp } from 'lucide-react';
import HeroBanner from '../components/home/HeroBanner';
import CategoryGrid from '../components/home/CategoryGrid';
import PromoBanners from '../components/home/PromoBanners';
import ProductCard from '../components/product/ProductCard';
import ProductSkeleton from '../components/common/ProductSkeleton';
import { productService } from '../services/productService';
import { MOCK_PRODUCTS } from '../utils/mockProducts';

const HomePage = () => {
  const [loading, setLoading] = useState(true);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [topDeals, setTopDeals] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const fetchHomeCatalog = async () => {
      try {
        const [trendingRes, featuredRes, allRes] = await Promise.allSettled([
          productService.getTrendingProducts(),
          productService.getFeaturedProducts(),
          productService.getProducts({ limit: 8 }),
        ]);

        if (!isMounted) return;

        // Trending products
        if (trendingRes.status === 'fulfilled' && trendingRes.value?.data?.products?.length > 0) {
          setTrendingProducts(trendingRes.value.data.products);
        } else {
          setTrendingProducts(MOCK_PRODUCTS.filter((p) => p.isTrending).slice(0, 4));
        }

        // Featured products
        if (featuredRes.status === 'fulfilled' && featuredRes.value?.data?.products?.length > 0) {
          setFeaturedProducts(featuredRes.value.data.products);
        } else {
          setFeaturedProducts(MOCK_PRODUCTS.filter((p) => p.isFeatured).slice(0, 4));
        }

        // Top deals
        if (allRes.status === 'fulfilled' && allRes.value?.data?.products?.length > 0) {
          setTopDeals(allRes.value.data.products.slice(4, 8));
        } else {
          setTopDeals(MOCK_PRODUCTS.slice(4, 8));
        }
      } catch {
        if (isMounted) {
          setTrendingProducts(MOCK_PRODUCTS.filter((p) => p.isTrending).slice(0, 4));
          setFeaturedProducts(MOCK_PRODUCTS.filter((p) => p.isFeatured).slice(0, 4));
          setTopDeals(MOCK_PRODUCTS.slice(4, 8));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchHomeCatalog();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* 1. Hero Banner Slider */}
      <HeroBanner />

      {/* 2. Visual Department Grid */}
      <CategoryGrid />

      {/* 3. Trending Products Section */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Trending Right Now
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Top requested gadgets, apparel & lifestyle essentials this week
              </p>
            </div>
          </div>

          <Link
            to="/products"
            className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group"
          >
            <span>See All</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            <ProductSkeleton count={4} />
          ) : (
            trendingProducts.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))
          )}
        </div>
      </section>

      {/* 4. Promotional Banners */}
      <PromoBanners />

      {/* 5. Featured Deals Section */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Featured Best Sellers
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Highest customer-rated products with verified user reviews
              </p>
            </div>
          </div>

          <Link
            to="/products"
            className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group"
          >
            <span>Explore Catalog</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            <ProductSkeleton count={4} />
          ) : (
            featuredProducts.map((product) => (
              <ProductCard key={product._id || product.id} product={product} />
            ))
          )}
        </div>
      </section>

      {/* 6. Special Value Picks Section */}
      <section className="py-12 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Recommended For You
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Curated picks across home, beauty, and accessories
                </p>
              </div>
            </div>

            <Link
              to="/products"
              className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? (
              <ProductSkeleton count={4} />
            ) : (
              topDeals.map((product) => (
                <ProductCard key={product._id || product.id} product={product} />
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
