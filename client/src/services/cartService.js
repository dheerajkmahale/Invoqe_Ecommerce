import api from './api';

export const cartService = {
  /**
   * Fetch current authenticated user's cart
   */
  getCart: async () => {
    const res = await api.get('/cart');
    return res.data;
  },

  /**
   * Add a product to cart
   */
  addToCart: async (productId, quantity = 1) => {
    const res = await api.post('/cart', { productId, quantity });
    return res.data;
  },

  /**
   * Update item quantity in cart
   */
  updateQuantity: async (productId, quantity) => {
    const res = await api.put(`/cart/${productId}`, { quantity });
    return res.data;
  },

  /**
   * Remove item from cart
   */
  removeFromCart: async (productId) => {
    const res = await api.delete(`/cart/${productId}`);
    return res.data;
  },

  /**
   * Clear all items in cart
   */
  clearCart: async () => {
    const res = await api.delete('/cart');
    return res.data;
  },

  /**
   * Synchronize guest cart items with server
   */
  syncCart: async (items) => {
    const res = await api.post('/cart/sync', { items });
    return res.data;
  },
};

