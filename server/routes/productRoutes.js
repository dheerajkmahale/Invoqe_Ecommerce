const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/products
 * @desc    Products module root endpoint
 * @access  Public
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Products Catalog API',
    endpoints: {
      getProducts: 'GET /api/products',
      getProductById: 'GET /api/products/:id',
      getFeatured: 'GET /api/products/featured',
      getTrending: 'GET /api/products/trending',
    },
  });
});

module.exports = router;

