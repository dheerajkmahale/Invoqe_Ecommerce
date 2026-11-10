/**
 * 404 Not Found Middleware
 * Handles all requests targeting unregistered API routes
 */
const notFoundHandler = (req, res, next) => {
  const error = new Error(`Route not found - [${req.method}] ${req.originalUrl}`);
  res.status(404);
  next(error);
};

module.exports = notFoundHandler;

