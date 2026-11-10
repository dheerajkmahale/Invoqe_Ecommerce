const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/categories
 * @desc    Categories module root endpoint
 * @access  Public
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Category Management API',
    endpoints: {
      getCategories: 'GET /api/categories',
      getCategoryBySlug: 'GET /api/categories/:slug',
    },
  });
});

module.exports = router;

