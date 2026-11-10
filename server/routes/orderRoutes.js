const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/orders
 * @desc    Orders & Checkout module root endpoint
 * @access  Private
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Order Processing & Tracking API',
    endpoints: {
      createOrder: 'POST /api/orders',
      getMyOrders: 'GET /api/orders/my-orders',
      getOrderById: 'GET /api/orders/:id',
      payOrder: 'PUT /api/orders/:id/pay',
    },
  });
});

module.exports = router;

