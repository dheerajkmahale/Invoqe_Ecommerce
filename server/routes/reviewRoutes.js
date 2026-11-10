const express = require('express');
const router = express.Router();

/**
 * @route   GET /api/reviews
 * @desc    Reviews & Ratings module root endpoint
 * @access  Public / Private
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Ratings & Customer Reviews API',
    endpoints: {
      getProductReviews: 'GET /api/reviews/product/:productId',
      createReview: 'POST /api/reviews/product/:productId',
      deleteReview: 'DELETE /api/reviews/:id',
    },
  });
});

module.exports = router;

