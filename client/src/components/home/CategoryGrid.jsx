import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const CATEGORY_CARDS = [
  {
    id: 'electronics',
    title: 'Electronics & Audio',
    subtitle: 'Laptops, Headphones & Tech',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&q=80',
    link: '/products?category=electronics',
    badge: 'Up to 35% Off',
  },
  {
    id: 'fashion',
    title: 'Fashion & Footwear',
    subtitle: 'Sneakers, Denim & Style',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=500&q=80',
    link: '/products?category=fashion',
    badge: 'Trending Styles',
  },
  {
    id: 'home',
    title: 'Home & Kitchen',
    subtitle: 'Coffee Makers & Vacuums',
    image: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=500&q=80',
    link: '/products?category=home',
    badge: 'Best Deals',
  },
  {
    id: 'beauty',
    title: 'Beauty & Fragrances',
    subtitle: 'Luxury Serums & Colognes',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=500&q=80',
    link: '/products?category=beauty',
    badge: 'Premium Care',
  },
  {
    id: 'sports',
    title: 'Sports & Fitness',
    subtitle: 'GPS Watches & Dumbbells',
    image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=500&q=80',
    link: '/products?category=sports',
    badge: 'Pro Equipment',
  },
  {
    id: 'accessories',
    title: 'Luxury Accessories',
    subtitle: 'Smartwatches & Sunglasses',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=80',
    link: '/products?category=accessories',
    badge: 'Classic Picks',
  },
];

const CategoryGrid = () => {
  return (
    <section className="py-12 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Featured Departments
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Browse top categories with verified manufacturer warranties
            </p>
          </div>
          <Link
            to="/products"
            className="text-xs sm:text-sm font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group"
          >
            <span>All Categories</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {CATEGORY_CARDS.map((cat) => (
            <Link
              key={cat.id}
              to={cat.link}
              className="group relative rounded-2xl overflow-hidden bg-slate-50 border border-slate-200/80 p-3 flex flex-col justify-between hover:shadow-lg hover:border-indigo-200 transition duration-300"
            >
              <div className="aspect-square w-full rounded-xl overflow-hidden bg-slate-100 mb-3 relative">
                <img
                  src={cat.image}
                  alt={cat.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                />
                <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900/80 text-white backdrop-blur-sm">
                  {cat.badge}
                </span>
              </div>

              <div>
                <h3 className="font-bold text-sm text-slate-900 group-hover:text-indigo-600 transition truncate">
                  {cat.title}
                </h3>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {cat.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoryGrid;

