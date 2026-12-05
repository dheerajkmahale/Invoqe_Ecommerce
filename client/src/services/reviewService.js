import api from './api';

export const reviewService = {
  /**
   * Fetch all reviews, distribution, and stats for a product
   */
  getProductReviews: async (productId, sort = 'newest') => {
    const res = await api.get(`/reviews/product/${productId}`, {
      params: { sort },
    });
    return res.data;
  },

  /**
   * Submit a new customer review
   */
  createReview: async ({ productId, rating, comment }) => {
    const res = await api.post('/reviews', { productId, rating, comment });
    return res.data;
  },

  /**
   * Update the authenticated customer's own review
   */
  updateReview: async (reviewId, { rating, comment }) => {
    const res = await api.put(`/reviews/${reviewId}`, { rating, comment });
    return res.data;
  },

  /**
   * Delete the authenticated customer's own review
   */
  deleteReview: async (reviewId) => {
    const res = await api.delete(`/reviews/${reviewId}`);
    return res.data;
  },

  /**
   * Bonus: Vote a review as helpful
   */
  voteHelpful: async (reviewId) => {
    const res = await api.post(`/reviews/${reviewId}/helpful`);
    return res.data;
  },
};
