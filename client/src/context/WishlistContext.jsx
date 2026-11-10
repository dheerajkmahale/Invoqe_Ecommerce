import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { wishlistService } from '../services/wishlistService';

const WishlistContext = createContext();

const GUEST_WISHLIST_KEY = 'invoqe_guest_wishlist';

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const syncInProgress = useRef(false);

  // Load guest wishlist from localStorage
  const loadGuestWishlist = () => {
    try {
      const saved = localStorage.getItem(GUEST_WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  // Synchronize wishlist state on auth status change
  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;
    setLoading(true);

    const initWishlist = async () => {
      if (isAuthenticated) {
        if (syncInProgress.current) return;
        syncInProgress.current = true;

        try {
          const guestWishlist = loadGuestWishlist();
          if (guestWishlist.length > 0) {
            const rawIds = guestWishlist.map((item) => item._id || item.id);
            const syncRes = await wishlistService.syncWishlist(rawIds);
            if (isMounted && syncRes?.data?.wishlist) {
              setWishlistItems(syncRes.data.wishlist.products || []);
              localStorage.removeItem(GUEST_WISHLIST_KEY);
            }
          } else {
            const res = await wishlistService.getWishlist();
            if (isMounted && res?.data?.wishlist) {
              setWishlistItems(res.data.wishlist.products || []);
            }
          }
        } catch (err) {
          console.error('[WishlistContext] Failed to load server wishlist:', err);
          if (isMounted) setWishlistItems(loadGuestWishlist());
        } finally {
          syncInProgress.current = false;
          if (isMounted) setLoading(false);
        }
      } else {
        // Guest mode
        if (isMounted) {
          setWishlistItems(loadGuestWishlist());
          setLoading(false);
        }
      }
    };

    initWishlist();

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, authLoading]);

  // Persist guest wishlist to localStorage when not authenticated
  useEffect(() => {
    if (!isAuthenticated && !loading && !authLoading) {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlistItems));
    }
  }, [wishlistItems, isAuthenticated, loading, authLoading]);

  /**
   * Toggle product in wishlist
   */
  const toggleWishlist = async (product) => {
    const prodId = product._id || product.id;
    const prodTitle = product.name || product.title || 'Product';

    if (isAuthenticated) {
      try {
        const res = await wishlistService.toggleWishlist(prodId);
        if (res?.data?.wishlist) {
          setWishlistItems(res.data.wishlist.products || []);
          if (res.action === 'added') {
            toast.success(`Saved "${prodTitle}" to wishlist`);
          } else {
            toast('Removed from your wishlist', { icon: '🤍' });
          }
        }
      } catch (err) {
        toast.error(err.message || 'Failed to update wishlist');
      }
    } else {
      // Guest local toggle
      setWishlistItems((prev) => {
        const exists = prev.some((item) => (item._id || item.id) === prodId);
        if (exists) {
          toast('Removed from your wishlist', { icon: '🤍' });
          return prev.filter((item) => (item._id || item.id) !== prodId);
        } else {
          toast.success(`Saved "${prodTitle}" to wishlist`);
          return [...prev, product];
        }
      });
    }
  };

  /**
   * Remove single product from wishlist
   */
  const removeFromWishlist = async (productId) => {
    if (isAuthenticated) {
      try {
        const res = await wishlistService.removeFromWishlist(productId);
        if (res?.data?.wishlist) {
          setWishlistItems(res.data.wishlist.products || []);
          toast('Removed from wishlist', { icon: '🤍' });
        }
      } catch (err) {
        toast.error(err.message || 'Failed to remove from wishlist');
      }
    } else {
      setWishlistItems((prev) =>
        prev.filter((item) => (item._id || item.id) !== productId)
      );
      toast('Removed from wishlist', { icon: '🤍' });
    }
  };

  /**
   * Clear all items in wishlist
   */
  const clearWishlist = async () => {
    if (isAuthenticated) {
      try {
        await wishlistService.clearWishlist();
        setWishlistItems([]);
        toast('Wishlist cleared', { icon: '🤍' });
      } catch (err) {
        toast.error(err.message || 'Failed to clear wishlist');
      }
    } else {
      setWishlistItems([]);
      localStorage.removeItem(GUEST_WISHLIST_KEY);
      toast('Wishlist cleared', { icon: '🤍' });
    }
  };

  /**
   * Check if a product is in wishlist
   */
  const isInWishlist = (productId) => {
    if (!productId) return false;
    return wishlistItems.some(
      (item) => (item._id || item.id)?.toString() === productId.toString()
    );
  };

  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        loading,
        toggleWishlist,
        removeFromWishlist,
        clearWishlist,
        isInWishlist,
        wishlistCount,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
