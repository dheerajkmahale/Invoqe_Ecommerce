const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/cart
 * @desc    Shopping Cart module root endpoint
 * @access  Private
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Shopping Cart API',
    endpoints: {
      getCart: 'GET /api/cart',
      addItem: 'POST /api/cart',
      updateItem: 'PUT /api/cart/:productId',
      removeItem: 'DELETE /api/cart/:productId',
      clearCart: 'DELETE /api/cart',
    },
  });
});

module.exports = router;

