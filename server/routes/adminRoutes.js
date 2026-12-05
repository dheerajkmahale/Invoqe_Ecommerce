const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/authMiddleware');
const { getAdminAnalytics, getAdminCategories } = require('../controllers/adminController');
const { getUsers, updateUserRole, deleteUser } = require('../controllers/userController');
const { getAllOrders, updateOrderStatus } = require('../controllers/orderController');
const { createProduct, updateProduct, deleteProduct } = require('../controllers/productController');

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
      categories: 'GET /api/admin/categories',
      users: 'GET /api/admin/users',
      products: 'POST /api/admin/products',
      orders: 'GET /api/admin/orders',
      updateOrderStatus: 'PUT /api/admin/orders/:id/status',
    },
  });
});

router.get('/analytics', getAdminAnalytics);
router.get('/categories', getAdminCategories);

router.get('/users', getUsers);
router.put('/users/:id/role', updateUserRole);
router.delete('/users/:id', deleteUser);

router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

router.post('/products', createProduct);
router.put('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

module.exports = router;
