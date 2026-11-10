const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/auth
 * @desc    Auth module root endpoint
 * @access  Public
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Authentication & Authorization API',
    endpoints: {
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      me: 'GET /api/auth/me',
      logout: 'POST /api/auth/logout',
    },
  });
});

module.exports = router;
