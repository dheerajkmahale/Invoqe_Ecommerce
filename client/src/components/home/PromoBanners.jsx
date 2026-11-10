import React from 'react';
import { Link } from 'react-router-dom';
import { Flame, Clock, ArrowRight, Sparkles } from 'lucide-react';

const PromoBanners = () => {
  return (
    <section className="py-8 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Banner 1: Deal of the Day */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-indigo-900 to-indigo-800 text-white p-6 sm:p-8 flex flex-col justify-between shadow-xl">
            <div className="z-10 max-w-sm">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold mb-4">
                <Flame className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                <span>Deal of the Day</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                Up to 45% Off Audio & Laptops
              </h3>
              <p className="text-sm text-indigo-200 mb-6 font-light">
                Premium noise cancelling headphones, studio monitors and ultrabooks at festival pricing.
              </p>
              <Link
                to="/products?category=electronics"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-950 font-bold text-sm hover:bg-indigo-50 transition shadow-md"
              >
                <span>Shop Deals</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="absolute right-0 bottom-0 w-1/2 h-full opacity-25 md:opacity-40 pointer-events-none">
              <img
                src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80"
                alt="Deal background"
                className="w-full h-full object-cover object-left"
              />
            </div>
          </div>

          {/* Banner 2: Premium Footwear & Fashion */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 sm:p-8 flex flex-col justify-between shadow-xl">
            <div className="z-10 max-w-sm">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold mb-4">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>New Season Arrivals</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                Lifestyle & Athletic Collection
              </h3>
              <p className="text-sm text-slate-300 mb-6 font-light">
                Nike Air, Levi’s denim and Garmin performance trackers crafted for daily comfort.
              </p>
              <Link
                to="/products?category=fashion"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-500 transition shadow-md"
              >
                <span>Explore Styles</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="absolute right-0 bottom-0 w-1/2 h-full opacity-25 md:opacity-40 pointer-events-none">
              <img
                src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80"
                alt="Fashion background"
                className="w-full h-full object-cover object-left"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PromoBanners;

