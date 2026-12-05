const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');

/**
 * Helper: Check on the server whether user has a delivered order containing the product.
 * Customers and admins cannot override or spoof this flag.
 */
const checkVerifiedPurchase = async (userId, productId) => {
  const deliveredOrder = await Order.exists({
    user: userId,
    'items.product': productId,
    orderStatus: 'delivered',
  });
  return Boolean(deliveredOrder);
};

/**
 * Helper: Atomically recalculate average rating and review count for a product.
 */
const recalculateProductRating = async (productId) => {
  const objectId = new mongoose.Types.ObjectId(productId);

  const stats = await Review.aggregate([
    { $match: { product: objectId } },
    {
      $group: {
        _id: '$product',
        numReviews: { $sum: 1 },
        avgRating: { $avg: '$rating' },
      },
    },
  ]);

  const numReviews = stats.length > 0 ? stats[0].numReviews : 0;
  const rating = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;

  await Product.findByIdAndUpdate(productId, {
    rating,
    numReviews,
  });

  return { rating, numReviews };
};

/**
 * Helper: Build star-rating distribution breakdown (5 down to 1)
 */
const getRatingDistribution = async (productId) => {
  const objectId = new mongoose.Types.ObjectId(productId);
  const distAgg = await Review.aggregate([
    { $match: { product: objectId } },
    {
      $group: {
        _id: '$rating',
        count: { $sum: 1 },
      },
    },
  ]);

  const distMap = new Map(distAgg.map((d) => [d._id, d.count]));
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: distMap.get(star) || 0,
  }));

  return distribution;
};

/**
 * @desc    Get all reviews for a product with rating distribution & sorting
 * @route   GET /api/reviews/product/:productId
 * @access  Public
 */
const getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { sort = 'newest' } = req.query;

    const product = await Product.findById(productId).select('rating numReviews');
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    let sortQuery = { createdAt: -1 };
    if (sort === 'highest' || sort === 'rating') {
      sortQuery = { rating: -1, createdAt: -1 };
    } else if (sort === 'helpful') {
      sortQuery = { helpfulCount: -1, createdAt: -1 };
    }

    const [reviews, distribution] = await Promise.all([
      Review.find({ product: productId })
        .populate('user', 'name') // Strictly exclude email, password, role, phone, address
        .sort(sortQuery)
        .select('-__v'),
      getRatingDistribution(productId),
    ]);

    const totalReviews = reviews.length;
    const avgFromReviews =
      totalReviews > 0
        ? Math.round(
            (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10
          ) / 10
        : product.rating;

    res.status(200).json({
      status: 'success',
      data: {
        reviews,
        totalReviews,
        averageRating: totalReviews > 0 ? avgFromReviews : product.rating,
        productStats: {
          rating: product.rating,
          numReviews: product.numReviews,
        },
        distribution,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new product review
 * @route   POST /api/reviews
 * @access  Private
 */
const createReview = async (req, res, next) => {
  try {
    const productId = req.body.productId || req.params.productId;
    const { rating, comment } = req.body;

    if (!productId) {
      res.status(400);
      throw new Error('Please provide a valid product ID');
    }

    // 1. Verify product exists
    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    // 2. Validate rating (1 to 5)
    const numericRating = Number(rating);
    if (
      rating === undefined ||
      rating === null ||
      Number.isNaN(numericRating) ||
      numericRating < 1 ||
      numericRating > 5
    ) {
      res.status(400);
      throw new Error('Rating must be a valid number between 1 and 5');
    }

    // 3. Validate comment text
    if (!comment || typeof comment !== 'string' || !comment.trim()) {
      res.status(400);
      throw new Error('Please provide a review comment');
    }

    if (comment.trim().length > 1000) {
      res.status(400);
      throw new Error('Review comment cannot exceed 1000 characters');
    }

    // 4. Prevent duplicate review per customer & product
    const existingReview = await Review.findOne({
      product: productId,
      user: req.user._id,
    });

    if (existingReview) {
      res.status(400);
      throw new Error('You have already submitted a review for this product');
    }

    // 5. Server-side verified purchase validation (ignores any client-submitted flags)
    const isVerifiedPurchase = await checkVerifiedPurchase(req.user._id, productId);

    const review = await Review.create({
      user: req.user._id,
      userName: req.user.name,
      product: productId,
      rating: numericRating,
      comment: comment.trim(),
      isVerifiedPurchase,
    });

    // 6. Recalculate Product.rating & Product.numReviews
    const productStats = await recalculateProductRating(productId);

    const populatedReview = await Review.findById(review._id)
      .populate('user', 'name')
      .select('-__v');

    res.status(201).json({
      status: 'success',
      message: 'Review submitted successfully',
      data: {
        review: populatedReview,
        productStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update own product review
 * @route   PUT /api/reviews/:reviewId
 * @access  Private
 */
const updateReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment } = req.body;

    const review = await Review.findById(reviewId);
    if (!review) {
      res.status(404);
      throw new Error('Review not found');
    }

    // Strict ownership enforcement: only author can edit their review
    if (review.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to edit another user\'s review');
    }

    if (rating !== undefined) {
      const numericRating = Number(rating);
      if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
        res.status(400);
        throw new Error('Rating must be a valid number between 1 and 5');
      }
      review.rating = numericRating;
    }

    if (comment !== undefined) {
      if (typeof comment !== 'string' || !comment.trim()) {
        res.status(400);
        throw new Error('Review comment cannot be empty');
      }
      if (comment.trim().length > 1000) {
        res.status(400);
        throw new Error('Review comment cannot exceed 1000 characters');
      }
      review.comment = comment.trim();
    }

    // Re-evaluate verified purchase strictly on the server
    review.isVerifiedPurchase = await checkVerifiedPurchase(req.user._id, review.product);
    review.userName = req.user.name;

    await review.save();

    // Recalculate product rating & review count
    const productStats = await recalculateProductRating(review.product);

    const populatedReview = await Review.findById(review._id)
      .populate('user', 'name')
      .select('-__v');

    res.status(200).json({
      status: 'success',
      message: 'Review updated successfully',
      data: {
        review: populatedReview,
        productStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete own product review
 * @route   DELETE /api/reviews/:reviewId
 * @access  Private
 */
const deleteReview = async (req, res, next) => {
  try {
    const { reviewId } = req.params;

    const review = await Review.findById(reviewId);
    if (!review) {
      res.status(404);
      throw new Error('Review not found');
    }

    // Strict ownership enforcement: users can only delete their own reviews
    if (review.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete another user\'s review');
    }

    const productId = review.product;
    await Review.findByIdAndDelete(review._id);

    // Recalculate product rating & review count
    const productStats = await recalculateProductRating(productId);

    res.status(200).json({
      status: 'success',
      message: 'Review deleted successfully',
      data: {
        productStats,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    [Bonus Feature] Vote a review as helpful (one vote per user, no self-voting)
 * @route   POST /api/reviews/:reviewId/helpful
 * @access  Private
 */
const voteReviewHelpful = async (req, res, next) => {
  try {
    const { reviewId } = req.params;

    const review = await Review.findById(reviewId);
    if (!review) {
      res.status(404);
      throw new Error('Review not found');
    }

    // Prevent voting on own review
    if (review.user.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot vote on your own review');
    }

    // Prevent duplicate helpfulness votes
    const alreadyVoted = review.helpfulVotes.some(
      (voterId) => voterId.toString() === req.user._id.toString()
    );

    if (alreadyVoted) {
      res.status(400);
      throw new Error('You have already marked this review as helpful');
    }

    review.helpfulVotes.push(req.user._id);
    review.helpfulCount = review.helpfulVotes.length;
    await review.save();

    const populatedReview = await Review.findById(review._id)
      .populate('user', 'name')
      .select('-__v');

    res.status(200).json({
      status: 'success',
      message: 'Review marked as helpful',
      data: {
        review: populatedReview,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProductReviews,
  createReview,
  updateReview,
  deleteReview,
  voteReviewHelpful,
};
