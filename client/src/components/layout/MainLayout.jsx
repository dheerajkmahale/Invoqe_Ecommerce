import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../common/Navbar';
import CategoryBar from '../common/CategoryBar';
import Footer from '../common/Footer';

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Global Navigation */}
      <Navbar />
      <CategoryBar />

      {/* Dynamic Page Outlet */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Global E-Commerce Footer */}
      <Footer />
    </div>
  );
};

export default MainLayout;

