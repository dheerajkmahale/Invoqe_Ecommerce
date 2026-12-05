import api from './api';

export const adminService = {
  /**
   * Fetch comprehensive analytics summary, trends, and alerts
   */
  getAnalytics: async () => {
    const res = await api.get('/admin/analytics');
    return res.data;
  },

  /**
   * Fetch all categories (including inactive) with product counts
   */
  getAdminCategories: async () => {
    const res = await api.get('/admin/categories');
    return res.data;
  },

  /**
   * Fetch all registered platform users
   */
  getUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },

  /**
   * Update user role (promote/demote admin)
   */
  updateUserRole: async (userId, role) => {
    const res = await api.put(`/admin/users/${userId}/role`, { role });
    return res.data;
  },

  /**
   * Delete a non-self user account
   */
  deleteUser: async (userId) => {
    const res = await api.delete(`/admin/users/${userId}`);
    return res.data;
  },
};
