const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/authMiddleware');

// Restrict all administrative endpoints to authenticated admins
router.use(protect);
router.use(admin);

/**
 * @route   GET /api/admin
 * @desc    Admin Operations & Analytics root endpoint
 * @access  Private/Admin
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Administration & Analytics API',
    authorizedAdmin: req.user.email,
    endpoints: {
      analytics: 'GET /api/admin/analytics',
      users: 'GET /api/admin/users',
      products: 'POST /api/admin/products',
      orders: 'GET /api/admin/orders',
      updateOrderStatus: 'PUT /api/admin/orders/:id/status',
    },
  });
});

module.exports = router;
