import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  Heart,
  ShoppingCart,
  User,
  Menu,
  X,
  ChevronDown,
  Shield,
  LogOut,
  PackageCheck,
  LogIn,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { categoryService } from '../../services/categoryService';
import { CATEGORIES } from '../../utils/mockProducts';

const Navbar = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [categories, setCategories] = useState(CATEGORIES);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);

  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const loadCategories = async () => {
      try {
        const res = await categoryService.getCategories();
        if (isMounted && res?.data?.categories?.length > 0) {
          const mapped = [
            { id: 'all', slug: 'all', name: 'All Departments' },
            ...res.data.categories.map((c) => ({
              id: c.slug,
              slug: c.slug,
              name: c.name,
            })),
          ];
          setCategories(mapped);
        }
      } catch {
        // Fallback to static CATEGORIES
      }
    };

    loadCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const queryParams = new URLSearchParams();
    if (searchTerm.trim()) {
      queryParams.set('search', searchTerm.trim());
    }
    if (selectedCategory && selectedCategory !== 'all') {
      queryParams.set('category', selectedCategory);
    }
    setMobileMenuOpen(false);
    navigate(`/products?${queryParams.toString()}`);
  };

  const handleLogout = async () => {
    setAccountDropdownOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <nav className="bg-slate-900 text-white sticky top-0 z-50 shadow-lg border-b border-slate-800">
      {/* Top Banner / Announcement Bar */}
      <div className="bg-indigo-600 text-xs font-medium py-1.5 px-4 text-center tracking-wide text-indigo-50 flex items-center justify-center gap-2">
        <span>✨ Invoqe Internship Project &bull; <strong>Free Express Delivery</strong> on all orders over ₹999</span>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 gap-4 sm:gap-8">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center space-x-2.5 shrink-0 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-md shadow-indigo-500/30 group-hover:scale-105 transition">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-white leading-none">
                INVOQE
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">
                Commerce
              </span>
            </div>
          </Link>

          {/* Search Bar (Desktop) */}
          <form
            onSubmit={handleSearch}
            className="hidden md:flex flex-1 max-w-2xl items-center relative"
          >
            <div className="flex w-full rounded-xl overflow-hidden bg-slate-800 border border-slate-700/80 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition">
              {/* Category Dropdown */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-800 text-slate-300 text-xs px-3 py-2.5 border-r border-slate-700 focus:outline-none cursor-pointer"
              >
                {categories.map((cat) => (
                  <option key={cat.id || cat.slug} value={cat.slug || cat.id} className="bg-slate-900 text-white">
                    {cat.name}
                  </option>
                ))}
              </select>

              {/* Input */}
              <input
                type="text"
                placeholder="Search products, brands, electronics, fashion..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-800 px-4 py-2 text-sm text-white placeholder-slate-400 focus:outline-none"
              />

              {/* Submit Button */}
              <button
                type="submit"
                aria-label="Search"
                className="bg-indigo-600 hover:bg-indigo-700 px-5 text-white flex items-center justify-center transition"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Right Action Icons */}
          <div className="flex items-center space-x-2 sm:space-x-5">
            {/* Account Section */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setAccountDropdownOpen((prev) => !prev)}
                  className="flex items-center space-x-2 py-1.5 px-2.5 rounded-xl hover:bg-slate-800 transition text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-indigo-600 border border-indigo-400 flex items-center justify-center text-white font-bold text-xs">
                    {user?.name ? user.name[0].toUpperCase() : 'U'}
                  </div>
                  <div className="hidden lg:flex flex-col">
                    <span className="text-[11px] text-slate-400 leading-none">
                      {user?.role === 'admin' ? 'Administrator' : 'Account'}
                    </span>
                    <span className="text-xs font-semibold text-white leading-tight flex items-center gap-1">
                      {user?.name?.split(' ')[0]}
                      <ChevronDown className="w-3 h-3 text-slate-400" />
                    </span>
                  </div>
                </button>

                {/* Dropdown Menu */}
                {accountDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 rounded-2xl bg-slate-800 border border-slate-700 shadow-2xl py-2 z-50 text-sm"
                    onMouseLeave={() => setAccountDropdownOpen(false)}
                  >
                    <div className="px-4 py-3 border-b border-slate-700/80">
                      <p className="text-xs text-slate-400">Signed in as</p>
                      <p className="font-semibold text-white truncate">{user.name}</p>
                      <p className="text-xs text-indigo-400 truncate">{user.email}</p>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/profile"
                        onClick={() => setAccountDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/60 transition"
                      >
                        <User className="w-4 h-4 text-indigo-400" />
                        My Profile
                      </Link>
                      <Link
                        to="/orders"
                        onClick={() => setAccountDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/60 transition"
                      >
                        <PackageCheck className="w-4 h-4 text-emerald-400" />
                        My Orders
                      </Link>
                      <Link
                        to="/wishlist"
                        onClick={() => setAccountDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/60 transition"
                      >
                        <Heart className="w-4 h-4 text-rose-400" />
                        My Wishlist
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setAccountDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-amber-400 hover:bg-slate-700/60 transition font-medium"
                        >
                          <Shield className="w-4 h-4 text-amber-400" />
                          Admin Dashboard
                        </Link>
                      )}
                    </div>

                    <div className="border-t border-slate-700/80 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-400 hover:bg-slate-700/60 transition text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700"
                >
                  <LogIn className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Sign In</span>
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Wishlist Link */}
            <Link
              to="/wishlist"
              className="relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition"
              title="My Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-slate-900 animate-pulse">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart Link */}
            <Link
              to="/cart"
              className="relative flex items-center gap-2 p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition border border-slate-700/80"
              title="Shopping Cart"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-indigo-400" />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-slate-900">
                    {cartCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline text-xs font-semibold">Cart</span>
            </Link>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden pb-3">
          <form onSubmit={handleSearch} className="flex rounded-xl overflow-hidden bg-slate-800 border border-slate-700">
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              className="bg-indigo-600 px-4 text-white flex items-center justify-center"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-900 px-4 pt-3 pb-6 space-y-3">
          <div className="text-xs uppercase font-bold text-slate-400 tracking-wider">
            Departments
          </div>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => (
              <Link
                key={cat.id || cat.slug}
                to={`/products${cat.slug && cat.slug !== 'all' ? `?category=${cat.slug}` : ''}`}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg bg-slate-800/80 text-xs font-medium text-slate-200 hover:bg-indigo-600 hover:text-white transition"
              >
                {cat.name}
              </Link>
            ))}
          </div>

          <div className="border-t border-slate-800 pt-3">
            {isAuthenticated ? (
              <div className="space-y-2">
                <div className="text-xs text-slate-400">
                  Signed in as <strong className="text-white">{user.name}</strong>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-xs font-medium text-slate-200 py-1"
                >
                  My Profile
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block text-xs font-medium text-amber-400 py-1"
                  >
                    Admin Dashboard &rarr;
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="text-xs text-rose-400 hover:underline py-1"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold text-center"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold text-center border border-slate-700"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
