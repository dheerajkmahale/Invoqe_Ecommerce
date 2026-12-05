const express = require('express');
const router = express.Router();
const {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
  voteReviewHelpful,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

/**
 * @route   GET /api/reviews
 * @desc    Reviews & Ratings module root endpoint
 * @access  Public
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    module: 'Ratings & Customer Reviews API',
    endpoints: {
      getProductReviews: 'GET /api/reviews/product/:productId',
      createReview: 'POST /api/reviews',
      updateReview: 'PUT /api/reviews/:reviewId',
      deleteReview: 'DELETE /api/reviews/:reviewId',
      voteHelpful: 'POST /api/reviews/:reviewId/helpful',
    },
  });
});

// Public review retrieval
router.get('/product/:productId', getProductReviews);

// Protected review actions
router.post('/', protect, createReview);
router.post('/product/:productId', protect, createReview);
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);

// Bonus helpfulness voting route
router.post('/:reviewId/helpful', protect, voteReviewHelpful);

module.exports = router;
