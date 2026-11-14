import api from './api';

export const wishlistService = {
  /**
   * Fetch current authenticated user's wishlist
   */
  getWishlist: async () => {
    const res = await api.get('/wishlist');
    return res.data;
  },

  /**
   * Add a product to wishlist
   */
  addToWishlist: async (productId) => {
    const res = await api.post('/wishlist', { productId });
    return res.data;
  },

  /**
   * Remove a product from wishlist
   */
  removeFromWishlist: async (productId) => {
    const res = await api.delete(`/wishlist/${productId}`);
    return res.data;
  },

  /**
   * Toggle a product in wishlist
   */
  toggleWishlist: async (productId) => {
    const res = await api.post('/wishlist/toggle', { productId });
    return res.data;
  },

  /**
   * Clear all items in wishlist
   */
  clearWishlist: async () => {
    const res = await api.delete('/wishlist');
    return res.data;
  },

  /**
   * Synchronize guest wishlist with server
   */
  syncWishlist: async (productIds) => {
    const res = await api.post('/wishlist/sync', { productIds });
    return res.data;
  },
};

