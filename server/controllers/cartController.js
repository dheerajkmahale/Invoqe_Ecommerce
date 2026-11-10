const Cart = require('../models/Cart');
const Product = require('../models/Product');

/**
 * Helper to validate, recalculate, and populate user's shopping cart
 */
const recalculateAndPopulateCart = async (cart) => {
  // Populate product details
  await cart.populate({
    path: 'items.product',
    select: 'name brand price originalPrice thumbnail images stock categoryName categorySlug',
  });

  const validItems = [];
  let totalPrice = 0;

  for (const item of cart.items) {
    // 1. Skip items whose product was deleted
    if (!item.product || !item.product._id) {
      continue;
    }

    // 2. Skip items that are completely out of stock
    if (item.product.stock <= 0) {
      continue;
    }

    // 3. Adjust quantity if stock is lower than in-cart quantity
    if (item.quantity > item.product.stock) {
      item.quantity = item.product.stock;
    }

    // 4. Always synchronize with current database selling price
    item.price = item.product.price;

    totalPrice += item.price * item.quantity;
    validItems.push({
      _id: item._id,
      product: item.product,
      quantity: item.quantity,
      price: item.price,
    });
  }

  // Save the cleaned items back to MongoDB using raw ObjectIds
  const dbItems = validItems.map((it) => ({
    _id: it._id,
    product: it.product._id,
    quantity: it.quantity,
    price: it.price,
  }));

  cart.items = dbItems;
  cart.totalPrice = totalPrice;
  await cart.save();

  // Attach populated product documents for immediate API response
  cart.items = validItems;
  return cart;
};

/**
 * @desc    Get current user's shopping cart
 * @route   GET /api/cart
 * @access  Private
 */
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [],
        totalPrice: 0,
      });
    }

    cart = await recalculateAndPopulateCart(cart);

    const totalItems = cart.items.reduce((acc, item) => acc + item.quantity, 0);

    res.status(200).json({
      status: 'success',
      data: {
        cart: {
          _id: cart._id,
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add product to cart
 * @route   POST /api/cart
 * @access  Private
 */
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!productId) {
      res.status(400);
      throw new Error('Please provide a valid product ID');
    }

    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) {
      res.status(400);
      throw new Error('Quantity must be a positive integer');
    }

    // Always fetch product from MongoDB to ensure valid price and stock
    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found in catalog');
    }

    if (product.stock <= 0) {
      res.status(400);
      throw new Error(`"${product.name}" is currently out of stock`);
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({
        user: req.user._id,
        items: [],
        totalPrice: 0,
      });
    }

    const existingIndex = cart.items.findIndex(
      (item) => (item.product?._id || item.product).toString() === productId.toString()
    );

    if (existingIndex > -1) {
      const currentQty = cart.items[existingIndex].quantity;
      const newQty = currentQty + qty;

      if (newQty > product.stock) {
        res.status(400);
        throw new Error(
          `Cannot add ${qty} more. Only ${product.stock} units available in stock (${currentQty} already in your cart).`
        );
      }

      cart.items[existingIndex].quantity = newQty;
      cart.items[existingIndex].price = product.price; // Enforce live price
    } else {
      if (qty > product.stock) {
        res.status(400);
        throw new Error(
          `Cannot add ${qty} units. Only ${product.stock} units available in stock.`
        );
      }

      cart.items.push({
        product: product._id,
        quantity: qty,
        price: product.price,
      });
    }

    cart = await recalculateAndPopulateCart(cart);

    const totalItems = cart.items.reduce((acc, item) => acc + item.quantity, 0);

    res.status(200).json({
      status: 'success',
      message: `Added "${product.name}" to cart`,
      data: {
        cart: {
          _id: cart._id,
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update item quantity in cart
 * @route   PUT /api/cart/:productId
 * @access  Private
 */
const updateCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    const qty = parseInt(quantity, 10);
    if (isNaN(qty)) {
      res.status(400);
      throw new Error('Please specify a valid numeric quantity');
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      res.status(404);
      throw new Error('Cart not found');
    }

    // If quantity is 0 or negative, remove the item
    if (qty <= 0) {
      cart.items = cart.items.filter(
        (item) => (item.product?._id || item.product).toString() !== productId.toString()
      );
      cart = await recalculateAndPopulateCart(cart);
      const totalItems = cart.items.reduce((acc, item) => acc + item.quantity, 0);
      return res.status(200).json({
        status: 'success',
        message: 'Item removed from cart',
        data: {
          cart: {
            _id: cart._id,
            items: cart.items,
            totalPrice: cart.totalPrice,
            totalItems,
          },
        },
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found in catalog');
    }

    if (qty > product.stock) {
      res.status(400);
      throw new Error(`Only ${product.stock} units available in stock`);
    }

    const itemIndex = cart.items.findIndex(
      (item) => (item.product?._id || item.product).toString() === productId.toString()
    );

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity = qty;
      cart.items[itemIndex].price = product.price;
    } else {
      cart.items.push({
        product: product._id,
        quantity: qty,
        price: product.price,
      });
    }

    cart = await recalculateAndPopulateCart(cart);

    const totalItems = cart.items.reduce((acc, item) => acc + item.quantity, 0);

    res.status(200).json({
      status: 'success',
      message: 'Cart quantity updated',
      data: {
        cart: {
          _id: cart._id,
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove single product from cart
 * @route   DELETE /api/cart/:productId
 * @access  Private
 */
const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      res.status(404);
      throw new Error('Cart not found');
    }

    cart.items = cart.items.filter(
      (item) => (item.product?._id || item.product).toString() !== productId.toString()
    );

    cart = await recalculateAndPopulateCart(cart);

    const totalItems = cart.items.reduce((acc, item) => acc + item.quantity, 0);

    res.status(200).json({
      status: 'success',
      message: 'Product removed from cart',
      data: {
        cart: {
          _id: cart._id,
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Clear all items in cart
 * @route   DELETE /api/cart
 * @access  Private
 */
const clearCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [],
        totalPrice: 0,
      });
    } else {
      cart.items = [];
      cart.totalPrice = 0;
      await cart.save();
    }

    res.status(200).json({
      status: 'success',
      message: 'Shopping cart cleared',
      data: {
        cart: {
          _id: cart._id,
          items: [],
          totalPrice: 0,
          totalItems: 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Synchronize guest cart items with user's MongoDB cart on login
 * @route   POST /api/cart/sync
 * @access  Private
 */
const syncCart = async (req, res, next) => {
  try {
    const { items = [] } = req.body;

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({
        user: req.user._id,
        items: [],
        totalPrice: 0,
      });
    }

    // Merge each guest item into the user's cart
    for (const guestItem of items) {
      const prodId = guestItem.product?._id || guestItem.product?.id || guestItem.productId;
      if (!prodId) continue;

      const product = await Product.findById(prodId);
      if (!product || product.stock <= 0) continue;

      const requestedQty = Math.max(1, parseInt(guestItem.quantity, 10) || 1);

      const existingIndex = cart.items.findIndex(
        (item) => (item.product?._id || item.product).toString() === prodId.toString()
      );

      if (existingIndex > -1) {
        // Merge quantities, capped at available stock
        const mergedQty = Math.min(
          cart.items[existingIndex].quantity + requestedQty,
          product.stock
        );
        cart.items[existingIndex].quantity = mergedQty;
        cart.items[existingIndex].price = product.price;
      } else {
        cart.items.push({
          product: product._id,
          quantity: Math.min(requestedQty, product.stock),
          price: product.price,
        });
      }
    }

    cart = await recalculateAndPopulateCart(cart);

    const totalItems = cart.items.reduce((acc, item) => acc + item.quantity, 0);

    res.status(200).json({
      status: 'success',
      message: 'Guest cart synchronized successfully',
      data: {
        cart: {
          _id: cart._id,
          items: cart.items,
          totalPrice: cart.totalPrice,
          totalItems,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  syncCart,
};
