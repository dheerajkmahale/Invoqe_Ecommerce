import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ShieldCheck, Truck, RefreshCw, Headphones, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

const Footer = () => {
  const [email, setEmail] = useState('');

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    toast.success('Thank you for subscribing to Invoqe VIP updates!');
    setEmail('');
  };

  return (
    <footer className="bg-slate-950 text-slate-400 text-sm border-t border-slate-800">
      {/* Value Proposition Highlights Banner */}
      <div className="border-b border-slate-800/80 bg-slate-900/60 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center shrink-0">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-semibold text-sm">Free Express Shipping</h4>
                <p className="text-xs text-slate-500 mt-0.5">On all orders above ₹999 across India</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-semibold text-sm">100% Secure Payments</h4>
                <p className="text-xs text-slate-500 mt-0.5">Razorpay, UPI & Encrypted Cards</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center shrink-0">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-semibold text-sm">7-Day Easy Returns</h4>
                <p className="text-xs text-slate-500 mt-0.5">Hassle-free replacement policy</p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
                <Headphones className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-semibold text-sm">Dedicated Support</h4>
                <p className="text-xs text-slate-500 mt-0.5">Customer service 24/7 online</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Info */}
          <div className="lg:col-span-2">
            <Link to="/" className="flex items-center space-x-2.5 mb-4 group">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span className="text-xl font-black text-white tracking-tight">
                INVOQE <span className="text-indigo-400 font-normal">COMMERCE</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400 max-w-sm mb-6">
              A high-performance modern e-commerce platform built for the Invoqe Full Stack Developer Internship. Featuring Amazon & Flipkart inspired catalog browsing, fast search, real-time cart, and dedicated administration.
            </p>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>REST API Status: <strong>Operational (MERN v1.0)</strong></span>
            </div>
          </div>

          {/* Department Links */}
          <div>
            <h5 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Shop Categories
            </h5>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/products?category=electronics" className="hover:text-white transition">
                  Electronics & Gadgets
                </Link>
              </li>
              <li>
                <Link to="/products?category=fashion" className="hover:text-white transition">
                  Fashion & Apparel
                </Link>
              </li>
              <li>
                <Link to="/products?category=home" className="hover:text-white transition">
                  Home & Kitchen Appliances
                </Link>
              </li>
              <li>
                <Link to="/products?category=beauty" className="hover:text-white transition">
                  Beauty & Personal Care
                </Link>
              </li>
              <li>
                <Link to="/products?category=sports" className="hover:text-white transition">
                  Sports & Fitness
                </Link>
              </li>
              <li>
                <Link to="/products?category=accessories" className="hover:text-white transition">
                  Luxury Accessories
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h5 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Customer Center
            </h5>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link to="/orders" className="hover:text-white transition">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition">
                  View Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <span className="text-slate-500">Shipping Rates & Policies</span>
              </li>
              <li>
                <span className="text-slate-500">Privacy & Terms</span>
              </li>
            </ul>
          </div>

          {/* Newsletter Subscribe */}
          <div>
            <h5 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Stay Connected
            </h5>
            <p className="text-xs text-slate-400 mb-3">
              Subscribe to get exclusive discount alerts and seasonal sales updates.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="flex rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-transparent px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Subscribe"
                  className="bg-indigo-600 hover:bg-indigo-700 px-3 text-white transition flex items-center justify-center"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <span className="text-[10px] text-slate-500">
                Zero spam. Unsubscribe anytime.
              </span>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-900 bg-black/40 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} INVOQE E-Commerce. Developed for Invoqe Full Stack Developer Internship.
          </p>
          <div className="flex items-center gap-4">
            <span className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-400">
              MERN Stack: React &bull; Node &bull; Express &bull; MongoDB
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
