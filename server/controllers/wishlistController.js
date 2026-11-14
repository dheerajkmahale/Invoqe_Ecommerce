const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');

/**
 * Helper to populate and clean user's wishlist
 */
const cleanAndPopulateWishlist = async (wishlist) => {
  await wishlist.populate({
    path: 'products',
    select: 'name brand price originalPrice thumbnail images stock rating numReviews categoryName categorySlug',
  });

  // Filter out any null entries (in case products were deleted from DB)
  const originalLength = wishlist.products.length;
  wishlist.products = wishlist.products.filter((p) => p !== null && p !== undefined);

  if (wishlist.products.length !== originalLength) {
    await wishlist.save();
  }

  return wishlist;
};

/**
 * @desc    Get current user's wishlist
 * @route   GET /api/wishlist
 * @access  Private
 */
const getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user._id,
        products: [],
      });
    }

    wishlist = await cleanAndPopulateWishlist(wishlist);

    res.status(200).json({
      status: 'success',
      data: {
        wishlist: {
          _id: wishlist._id,
          products: wishlist.products,
          totalItems: wishlist.products.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add product to wishlist
 * @route   POST /api/wishlist
 * @access  Private
 */
const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      res.status(400);
      throw new Error('Please provide a valid product ID');
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found in catalog');
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = new Wishlist({
        user: req.user._id,
        products: [],
      });
    }

    const exists = wishlist.products.some(
      (id) => id.toString() === productId.toString()
    );

    if (!exists) {
      wishlist.products.push(product._id);
      await wishlist.save();
    }

    wishlist = await cleanAndPopulateWishlist(wishlist);

    res.status(200).json({
      status: 'success',
      message: `"${product.name}" added to wishlist`,
      data: {
        wishlist: {
          _id: wishlist._id,
          products: wishlist.products,
          totalItems: wishlist.products.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove product from wishlist
 * @route   DELETE /api/wishlist/:productId
 * @access  Private
 */
const removeFromWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      res.status(404);
      throw new Error('Wishlist not found');
    }

    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId.toString()
    );

    await wishlist.save();
    wishlist = await cleanAndPopulateWishlist(wishlist);

    res.status(200).json({
      status: 'success',
      message: 'Product removed from wishlist',
      data: {
        wishlist: {
          _id: wishlist._id,
          products: wishlist.products,
          totalItems: wishlist.products.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle product in wishlist
 * @route   POST /api/wishlist/toggle
 * @access  Private
 */
const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      res.status(400);
      throw new Error('Please provide a valid product ID');
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found in catalog');
    }

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = new Wishlist({
        user: req.user._id,
        products: [],
      });
    }

    const index = wishlist.products.findIndex(
      (id) => id.toString() === productId.toString()
    );

    let action = 'added';
    if (index > -1) {
      wishlist.products.splice(index, 1);
      action = 'removed';
    } else {
      wishlist.products.push(product._id);
      action = 'added';
    }

    await wishlist.save();
    wishlist = await cleanAndPopulateWishlist(wishlist);

    res.status(200).json({
      status: 'success',
      action,
      message:
        action === 'added'
          ? `"${product.name}" added to wishlist`
          : `"${product.name}" removed from wishlist`,
      data: {
        wishlist: {
          _id: wishlist._id,
          products: wishlist.products,
          totalItems: wishlist.products.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Clear all items in user's wishlist
 * @route   DELETE /api/wishlist
 * @access  Private
 */
const clearWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: req.user._id,
        products: [],
      });
    } else {
      wishlist.products = [];
      await wishlist.save();
    }

    res.status(200).json({
      status: 'success',
      message: 'Wishlist cleared',
      data: {
        wishlist: {
          _id: wishlist._id,
          products: [],
          totalItems: 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Synchronize guest wishlist with MongoDB on login
 * @route   POST /api/wishlist/sync
 * @access  Private
 */
const syncWishlist = async (req, res, next) => {
  try {
    const { productIds = [] } = req.body;

    let wishlist = await Wishlist.findOne({ user: req.user._id });
    if (!wishlist) {
      wishlist = new Wishlist({
        user: req.user._id,
        products: [],
      });
    }

    for (const rawId of productIds) {
      const pid = rawId?._id || rawId?.id || rawId;
      if (!pid) continue;

      const product = await Product.findById(pid);
      if (!product) continue;

      const alreadyExists = wishlist.products.some(
        (id) => id.toString() === product._id.toString()
      );

      if (!alreadyExists) {
        wishlist.products.push(product._id);
      }
    }

    await wishlist.save();
    wishlist = await cleanAndPopulateWishlist(wishlist);

    res.status(200).json({
      status: 'success',
      message: 'Guest wishlist synchronized successfully',
      data: {
        wishlist: {
          _id: wishlist._id,
          products: wishlist.products,
          totalItems: wishlist.products.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  toggleWishlist,
  clearWishlist,
  syncWishlist,
};

