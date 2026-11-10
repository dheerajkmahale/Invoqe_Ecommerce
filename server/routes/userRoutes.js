const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/users
 * @desc    Users module root endpoint
 * @access  Private
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'User Profile & Management API',
    endpoints: {
      profile: 'GET /api/users/profile',
      updateProfile: 'PUT /api/users/profile',
    },
  });
});

module.exports = router;
