const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protect middleware: Verifies JWT token from Authorization header or HTTP-only cookie
 */
const protect = async (req, res, next) => {
  let token;

  // 1. Check Bearer token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }
  // 2. Fallback to HTTP-only cookie
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    res.status(401);
    return next(new Error('Not authorized: Access token is missing or not provided'));
  }

  try {
    const secret = process.env.JWT_SECRET || 'invoqe_ecommerce_jwt_secret_internship_2026_super_secure_key';
    const decoded = jwt.verify(token, secret);

    // Fetch user from MongoDB excluding password
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      res.status(401);
      return next(new Error('User account no longer exists in system'));
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401);
    return next(error);
  }
};

/**
 * Admin authorization middleware: Restricts endpoint to admin role
 */
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403);
    next(new Error('Access denied: Administrative privileges required'));
  }
};

module.exports = { protect, admin };
