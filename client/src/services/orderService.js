import api from './api';

export const orderService = {
  /**
   * Create new customer order
   */
  createOrder: async (orderData) => {
    const res = await api.post('/orders', orderData);
    return res.data;
  },

  /**
   * Get logged-in user's orders
   */
  getMyOrders: async (params = {}) => {
    const res = await api.get('/orders/my-orders', { params });
    return res.data;
  },

  /**
   * Get order details by ID
   */
  getOrderById: async (id) => {
    const res = await api.get(`/orders/${id}`);
    return res.data;
  },

  /**
   * Cancel an order and restore stock
   */
  cancelOrder: async (id) => {
    const res = await api.put(`/orders/${id}/cancel`);
    return res.data;
  },

  /**
   * Mark order as paid
   */
  payOrder: async (id, paymentResult = {}) => {
    const res = await api.put(`/orders/${id}/pay`, paymentResult);
    return res.data;
  },

  /**
   * Get all orders across the platform (Admin)
   */
  getAllOrders: async (params = {}) => {
    const res = await api.get('/orders', { params });
    return res.data;
  },

  /**
   * Update order status (Admin)
   */
  updateOrderStatus: async (id, status) => {
    const res = await api.put(`/orders/${id}/status`, { status });
    return res.data;
  },
};

