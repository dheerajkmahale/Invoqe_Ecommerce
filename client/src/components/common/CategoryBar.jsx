import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Laptop,
  Shirt,
  Home,
  Sparkle,
  Dumbbell,
  Watch,
  Layers,
} from 'lucide-react';
import { categoryService } from '../../services/categoryService';
import { CATEGORIES } from '../../utils/mockProducts';

const ICONS = {
  Sparkles: Sparkles,
  Laptop: Laptop,
  Shirt: Shirt,
  Home: Home,
  Sparkle: Sparkle,
  Dumbbell: Dumbbell,
  Watch: Watch,
};

const CategoryBar = () => {
  const [searchParams] = useSearchParams();
  const currentCategory = searchParams.get('category') || 'all';
  const [categories, setCategories] = useState(CATEGORIES);

  useEffect(() => {
    let isMounted = true;
    const fetchCats = async () => {
      try {
        const res = await categoryService.getCategories();
        if (isMounted && res?.data?.categories?.length > 0) {
          const apiCats = [
            { id: 'all', name: 'All Departments', icon: 'Sparkles', slug: 'all' },
            ...res.data.categories.map((c) => ({
              id: c.slug,
              slug: c.slug,
              name: c.name,
              icon: c.icon || 'Layers',
            })),
          ];
          setCategories(apiCats);
        }
      } catch {
        // Fallback to static CATEGORIES
      }
    };

    fetchCats();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="bg-white border-b border-slate-200/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-2 sm:space-x-6 overflow-x-auto py-2.5 no-scrollbar scroll-smooth">
          {categories.map((cat) => {
            const Icon = ICONS[cat.icon] || Layers;
            const isActive = currentCategory === cat.slug || (currentCategory === 'all' && cat.id === 'all');

            return (
              <Link
                key={cat.id || cat.slug}
                to={`/products${cat.slug && cat.slug !== 'all' ? `?category=${cat.slug}` : ''}`}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200 shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                    : 'text-slate-600 hover:text-indigo-600 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CategoryBar;
