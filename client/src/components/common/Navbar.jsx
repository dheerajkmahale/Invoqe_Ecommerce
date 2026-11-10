import React, { useState } from 'react';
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
  UserCheck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { CATEGORIES } from '../../utils/mockProducts';

const Navbar = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);

  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, isAuthenticated, isAdmin, demoLogin, logout } = useAuth();
  const navigate = useNavigate();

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

  return (
    <nav className="bg-slate-900 text-white sticky top-0 z-50 shadow-lg border-b border-slate-800">
      {/* Top Banner / Announcement Bar */}
      <div className="bg-indigo-600 text-xs font-medium py-1.5 px-4 text-center tracking-wide text-indigo-50 flex items-center justify-center gap-2">
        <span>✨ Invoqe Internship Project Showcase &bull; <strong>Free Express Delivery</strong> on all orders over ₹999</span>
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
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id} className="bg-slate-900 text-white">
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
            {/* Account Dropdown */}
            <div className="relative">
              <button
                onClick={() => setAccountDropdownOpen((prev) => !prev)}
                className="flex items-center space-x-2 py-1.5 px-2.5 rounded-xl hover:bg-slate-800 transition text-left"
              >
                {isAuthenticated && user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-8 h-8 rounded-full border border-indigo-500 object-cover"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                    <User className="w-4 h-4" />
                  </div>
                )}
                <div className="hidden lg:flex flex-col">
                  <span className="text-[11px] text-slate-400 leading-none">
                    {isAuthenticated ? 'Hello,' : 'Sign In'}
                  </span>
                  <span className="text-xs font-semibold text-white leading-tight flex items-center gap-1">
                    {isAuthenticated ? user.name.split(' ')[0] : 'Account'}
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
                  {isAuthenticated ? (
                    <>
                      <div className="px-4 py-3 border-b border-slate-700/80">
                        <p className="text-xs text-slate-400">Signed in as</p>
                        <p className="font-semibold text-white truncate">{user.name}</p>
                        <p className="text-xs text-indigo-400">{user.email}</p>
                      </div>

                      <div className="py-1">
                        <Link
                          to="/orders"
                          onClick={() => setAccountDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/60 transition"
                        >
                          <PackageCheck className="w-4 h-4 text-indigo-400" />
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
                          onClick={() => {
                            logout();
                            setAccountDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-400 hover:bg-slate-700/60 transition text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-4">
                      <p className="text-xs text-slate-400 mb-3">
                        Switch demo account to test customer or admin features:
                      </p>
                      <button
                        onClick={() => {
                          demoLogin('customer');
                          setAccountDropdownOpen(false);
                        }}
                        className="w-full mb-2 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs flex items-center justify-center gap-2 transition"
                      >
                        <UserCheck className="w-4 h-4" />
                        Sign In as Customer
                      </button>
                      <button
                        onClick={() => {
                          demoLogin('admin');
                          setAccountDropdownOpen(false);
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-slate-700 hover:bg-slate-600 text-amber-400 font-medium text-xs flex items-center justify-center gap-2 transition border border-amber-500/30"
                      >
                        <Shield className="w-4 h-4" />
                        Sign In as Admin
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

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
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                to={`/products${cat.id !== 'all' ? `?category=${cat.id}` : ''}`}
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
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="text-xs text-rose-400 hover:underline py-1"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    demoLogin('customer');
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                >
                  Customer Demo
                </button>
                <button
                  onClick={() => {
                    demoLogin('admin');
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 py-2 rounded-lg bg-slate-800 text-amber-400 text-xs font-semibold border border-amber-500/30"
                >
                  Admin Demo
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

