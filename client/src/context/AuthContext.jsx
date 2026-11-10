import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('invoqe_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem('invoqe_token') || null;
  });

  const [loading, setLoading] = useState(true);

  // Restore and verify user session on app startup
  useEffect(() => {
    const verifyUserSession = async () => {
      const storedToken = localStorage.getItem('invoqe_token');
      if (storedToken) {
        try {
          const res = await authService.getMe();
          if (res?.data?.user) {
            setUser(res.data.user);
            localStorage.setItem('invoqe_user', JSON.stringify(res.data.user));
          }
        } catch {
          // Token expired or invalid
          setUser(null);
          setToken(null);
          localStorage.removeItem('invoqe_user');
          localStorage.removeItem('invoqe_token');
        }
      }
      setLoading(false);
    };

    verifyUserSession();
  }, []);

  /**
   * User login with email and password
   */
  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authService.login({ email, password });
      const userData = res.data.user;
      const userToken = res.data.token;

      setUser(userData);
      setToken(userToken);

      localStorage.setItem('invoqe_user', JSON.stringify(userData));
      localStorage.setItem('invoqe_token', userToken);

      toast.success(`Welcome back, ${userData.name}!`);
      return userData;
    } catch (err) {
      toast.error(err.message || 'Login failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * User registration
   */
  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await authService.register(userData);
      const newUser = res.data.user;
      const newToken = res.data.token;

      setUser(newUser);
      setToken(newToken);

      localStorage.setItem('invoqe_user', JSON.stringify(newUser));
      localStorage.setItem('invoqe_token', newToken);

      toast.success(`Welcome to Invoqe, ${newUser.name}!`);
      return newUser;
    } catch (err) {
      toast.error(err.message || 'Registration failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  /**
   * User logout
   */
  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Continue client cleanup even if network fails
    } finally {
      setUser(null);
      setToken(null);
      localStorage.removeItem('invoqe_user');
      localStorage.removeItem('invoqe_token');
      toast('You have been logged out', { icon: '👋' });
    }
  };

  /**
   * Update profile information
   */
  const updateProfile = async (profileData) => {
    try {
      const res = await authService.updateProfile(profileData);
      const updatedUser = res.data.user;
      setUser(updatedUser);
      localStorage.setItem('invoqe_user', JSON.stringify(updatedUser));
      toast.success('Profile details updated successfully');
      return updatedUser;
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
      throw err;
    }
  };

  /**
   * Change account password
   */
  const changePassword = async (currentPassword, newPassword) => {
    try {
      const res = await authService.changePassword({ currentPassword, newPassword });
      if (res.data?.token) {
        setToken(res.data.token);
        localStorage.setItem('invoqe_token', res.data.token);
      }
      toast.success('Password changed successfully');
      return res;
    } catch (err) {
      toast.error(err.message || 'Failed to change password');
      throw err;
    }
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated,
        isAdmin,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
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
