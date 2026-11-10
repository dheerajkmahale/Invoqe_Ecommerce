import api from './api';

export const productService = {
  /**
   * Get products with query parameters (search, category, brand, minPrice, maxPrice, rating, inStock, sort, page, limit)
   */
  getProducts: async (params = {}) => {
    const response = await api.get('/products', { params });
    return response.data;
  },

  /**
   * Get all distinct brands in product catalog
   */
  getBrands: async () => {
    const response = await api.get('/products/brands');
    return response.data;
  },

  /**
   * Get single product by MongoDB ID
   */
  getProductById: async (id) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  /**
   * Get featured products for homepage
   */
  getFeaturedProducts: async () => {
    const response = await api.get('/products/featured');
    return response.data;
  },

  /**
   * Get trending products for homepage
   */
  getTrendingProducts: async () => {
    const response = await api.get('/products/trending');
    return response.data;
  },

  /**
   * Create a new product (Admin only)
   */
  createProduct: async (productData) => {
    const response = await api.post('/products', productData);
    return response.data;
  },

  /**
   * Update existing product (Admin only)
   */
  updateProduct: async (id, productData) => {
    const response = await api.put(`/products/${id}`, productData);
    return response.data;
  },

  /**
   * Delete product (Admin only)
   */
  deleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
  },
};
