import React from 'react';
import { ShoppingBag, ShieldCheck, Zap, Sparkles } from 'lucide-react';

function App() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">
              INVOQE <span className="text-indigo-400 font-normal">COMMERCE</span>
            </span>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Phase 1: Initialized & Verified
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-sm font-medium mb-6">
          <Sparkles className="w-4 h-4" />
          Production-Grade MERN Architecture
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-4">
          Invoqe Full Stack E-Commerce Platform
        </h1>
        <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10">
          Designed and engineered for high-performance e-commerce: featuring Amazon & Flipkart inspired customer browsing, search & filters, shopping cart, checkout, and dedicated administrative analytics.
        </p>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 shadow-xl hover:border-indigo-500/50 transition">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Modern React + Vite</h3>
            <p className="text-sm text-slate-400">
              Tailwind CSS, Lucide React, React Router DOM, and Recharts configured for fast customer and admin experiences.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 shadow-xl hover:border-indigo-500/50 transition">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Node.js & Express REST</h3>
            <p className="text-sm text-slate-400">
              Modular MVC architecture with JWT auth, role-based access control, security headers, and rate limiting.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-800/60 border border-slate-700/60 shadow-xl hover:border-indigo-500/50 transition">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-4">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Cloud Database</h3>
            <p className="text-sm text-slate-400">
              Mongoose models with indexing for products, categories, orders, carts, reviews, and user profiles.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">
        Invoqe Internship Project &bull; Built with MERN Stack
      </footer>
    </div>
  );
}

export default App;
