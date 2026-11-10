import React, { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('invoqe_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('invoqe_token') || null;
  });

  useEffect(() => {
    if (user && token) {
      localStorage.setItem('invoqe_user', JSON.stringify(user));
      localStorage.setItem('invoqe_token', token);
    } else {
      localStorage.removeItem('invoqe_user');
      localStorage.removeItem('invoqe_token');
    }
  }, [user, token]);

  // Demo fast login for Phase 2 UI interaction
  const demoLogin = (role = 'customer') => {
    const dummyUser = role === 'admin'
      ? {
          _id: 'admin_001',
          name: 'Invoqe Administrator',
          email: 'admin@invoqe.com',
          role: 'admin',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        }
      : {
          _id: 'cust_001',
          name: 'Alex Johnson',
          email: 'alex.johnson@example.com',
          role: 'customer',
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        };

    setUser(dummyUser);
    setToken('demo_jwt_token_phase2');
    toast.success(`Welcome back, ${dummyUser.name}!`);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    toast('You have been logged out', { icon: '👋' });
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        demoLogin,
        logout,
        setUser,
        setToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

