const jwt = require('jsonwebtoken');

/**
 * Resolves the JWT signing/verification secret.
 * In production, JWT_SECRET must be explicitly configured.
 */
const getJwtSecret = () => {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim()) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be configured in production');
  }
  return 'invoqe_ecommerce_jwt_secret_dev_only_fallback_key';
};

/**
 * Generates a signed JSON Web Token (JWT)
 * @param {string} id - User ID
 * @param {string} role - User role ('customer' | 'admin')
 * @returns {string} Signed JWT token
 */
const generateToken = (id, role = 'customer') => {
  const secret = getJwtSecret();
  const expiresIn = process.env.JWT_EXPIRE || '7d';

  return jwt.sign({ id, role }, secret, {
    expiresIn,
  });
};

/**
 * Sends JWT token in an HTTP-Only secure cookie and returns standardized JSON
 * @param {object} user - Mongoose User document or plain user object
 * @param {number} statusCode - HTTP status code
 * @param {object} res - Express response object
 * @param {string} message - Success message
 */
const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = generateToken(user._id, user.role);

  // Cookie options
  const isProduction = process.env.NODE_ENV === 'production';
  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    httpOnly: true, // Prevents XSS attacks
    secure: isProduction, // HTTPS only in production
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };

  res
    .status(statusCode)
    .cookie('token', token, cookieOptions)
    .json({
      status: 'success',
      message,
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone || '',
          address: user.address || {},
          avatar: user.avatar || '',
        },
        token,
      },
    });
};

module.exports = { getJwtSecret, generateToken, sendTokenResponse };
