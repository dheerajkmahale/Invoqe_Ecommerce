import React from 'react';
import { Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from '../common/Navbar';
import CategoryBar from '../common/CategoryBar';
import Footer from '../common/Footer';

const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Toast Notification Container */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#0f172a',
            color: '#f8fafc',
            borderRadius: '1rem',
            padding: '12px 16px',
            fontSize: '13px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
          },
          success: {
            iconTheme: {
              primary: '#6366f1',
              secondary: '#ffffff',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#ffffff',
            },
          },
        }}
      />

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

