const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');

/**
 * Generate unique Invoqe tracking number
 */
const generateTrackingNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `INVOQE-${timestamp}-${random}`;
};

/**
 * @desc    Create new customer order
 * @route   POST /api/orders
 * @access  Private
 */
const createOrder = async (req, res, next) => {
  try {
    const {
      orderItems,
      shippingAddress,
      paymentMethod = 'card',
      couponCode = '',
      paymentResult,
    } = req.body;

    // 1. Validate shipping address
    if (!shippingAddress || typeof shippingAddress !== 'object') {
      res.status(400);
      throw new Error('Please provide shipping address');
    }

    const { fullName, phone, address, city, state, pincode } = shippingAddress;
    if (
      typeof fullName !== 'string' || !fullName.trim() ||
      typeof phone !== 'string' || !phone.trim() ||
      typeof address !== 'string' || !address.trim() ||
      typeof city !== 'string' || !city.trim() ||
      typeof state !== 'string' || !state.trim() ||
      typeof pincode !== 'string' || !pincode.trim()
    ) {
      res.status(400);
      throw new Error('All shipping address fields (Name, Phone, Address, City, State, PIN Code) are required');
    }

    // Validate payment method before any inventory mutation
    const validPaymentMethods = ['card', 'cod', 'razorpay', 'upi'];
    const normalizedPaymentMethod =
      typeof paymentMethod === 'string' ? paymentMethod.trim().toLowerCase() : '';
    if (!validPaymentMethods.includes(normalizedPaymentMethod)) {
      res.status(400);
      throw new Error(`Invalid payment method. Must be one of: ${validPaymentMethods.join(', ')}`);
    }

    // 2. Resolve items to order (from body or user's MongoDB cart)
    let rawItems = orderItems;
    if (!rawItems || rawItems.length === 0) {
      const userCart = await Cart.findOne({ user: req.user._id });
      if (userCart && userCart.items.length > 0) {
        rawItems = userCart.items.map((it) => ({
          productId: it.product.toString(),
          quantity: it.quantity,
        }));
      }
    }

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      res.status(400);
      throw new Error('No items in order. Please add products to cart before checkout.');
    }

    // Merge duplicate productIds in orderItems so cumulative quantity is checked against stock
    const mergedQuantities = new Map();
    for (const item of rawItems) {
      const prodId = (item.productId || item.product?._id || item.product || '').toString();
      const qty = parseInt(item.quantity, 10);

      if (!prodId || isNaN(qty) || qty <= 0) {
        res.status(400);
        throw new Error('Invalid product or quantity specified');
      }

      mergedQuantities.set(prodId, (mergedQuantities.get(prodId) || 0) + qty);
    }

    // 3. Validate products, inventory stock, and snapshot live prices
    const validatedItems = [];
    let itemsPrice = 0;

    for (const [prodId, qty] of mergedQuantities.entries()) {
      const product = await Product.findById(prodId);
      if (!product) {
        res.status(404);
        throw new Error(`Product not found for ID: ${prodId}`);
      }

      if (product.stock < qty) {
        res.status(400);
        throw new Error(
          `Insufficient stock for "${product.name}". Requested ${qty}, but only ${product.stock} units are currently available.`
        );
      }

      const itemPrice = product.price; // Enforce live price from MongoDB
      itemsPrice += itemPrice * qty;

      validatedItems.push({
        product: product._id,
        name: product.name,
        image: product.thumbnail || (product.images && product.images[0]) || '',
        price: itemPrice,
        quantity: qty,
      });
    }

    // 4. Calculate Discounts & Shipping Fee
    let discountPrice = 0;
    const cleanCoupon = typeof couponCode === 'string' ? couponCode.trim().toUpperCase() : '';
    if (cleanCoupon === 'INVOQE10') {
      discountPrice = Math.round((itemsPrice * 10) / 100);
    } else if (cleanCoupon === 'FESTIVE20' && itemsPrice > 5000) {
      discountPrice = Math.round((itemsPrice * 20) / 100);
    }

    const priceAfterDiscount = Math.max(0, itemsPrice - discountPrice);
    const shippingPrice = priceAfterDiscount > 999 ? 0 : 99;
    const totalPrice = priceAfterDiscount + shippingPrice;

    // 5. Conditionally decrement inventory stock atomically with rollback protection
    const decrementedItems = [];
    try {
      for (const item of validatedItems) {
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: item.product, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true }
        );

        if (!updatedProduct) {
          res.status(400);
          throw new Error(
            `Insufficient stock for "${item.name}". Please review your cart and try again.`
          );
        }

        decrementedItems.push(item);
      }

      // 6. Setup initial payment and order status
      const isCOD = normalizedPaymentMethod === 'cod';
      const isPaid =
        !isCOD &&
        (Boolean(paymentResult?.id) ||
          normalizedPaymentMethod === 'card' ||
          normalizedPaymentMethod === 'upi');
      const paymentStatus = isPaid ? 'completed' : 'pending';
      const initialOrderStatus = isCOD ? 'confirmed' : 'processing';

      const order = new Order({
        user: req.user._id,
        items: validatedItems,
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          country:
            typeof shippingAddress.country === 'string' && shippingAddress.country.trim()
              ? shippingAddress.country.trim()
              : 'India',
        },
        paymentMethod: normalizedPaymentMethod,
        paymentStatus,
        paymentResult: isPaid
          ? {
              id: paymentResult?.id || `PAY-${Date.now()}`,
              status: 'COMPLETED',
              update_time: new Date().toISOString(),
              email_address: req.user.email,
            }
          : undefined,
        orderStatus: initialOrderStatus,
        itemsPrice,
        discountPrice,
        shippingPrice,
        totalPrice,
        isPaid,
        paidAt: isPaid ? new Date() : undefined,
        isDelivered: false,
        trackingNumber: generateTrackingNumber(),
      });

      const savedOrder = await order.save();

      // 7. Clear user's shopping cart after successful order creation
      await Cart.findOneAndUpdate(
        { user: req.user._id },
        { items: [], totalPrice: 0 }
      );

      res.status(201).json({
        status: 'success',
        message: 'Order created successfully',
        data: {
          order: savedOrder,
        },
      });
    } catch (innerError) {
      // Roll back any inventory decrements if a later item or order.save() failed
      for (const decItem of decrementedItems) {
        await Product.findByIdAndUpdate(decItem.product, {
          $inc: { stock: decItem.quantity },
        });
      }
      throw innerError;
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get logged in user's orders
 * @route   GET /api/orders/my-orders
 * @access  Private
 */
const getMyOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const query = { user: req.user._id };
    if (req.query.status) {
      query.orderStatus = req.query.status.toLowerCase();
    }

    const [total, orders] = await Promise.all([
      Order.countDocuments(query),
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('items.product', 'name thumbnail brand categorySlug'),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        orders,
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get order by ID
 * @route   GET /api/orders/:id
 * @access  Private
 */
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email')
      .populate('items.product', 'name thumbnail brand categorySlug');

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    // Verify ownership or admin privileges
    const isOwner = order.user && order.user._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to access this order');
    }

    res.status(200).json({
      status: 'success',
      data: {
        order,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel order and restore inventory stock
 * @route   PUT /api/orders/:id/cancel
 * @access  Private
 */
const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const isOwner = order.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to cancel this order');
    }

    if (order.orderStatus === 'cancelled') {
      res.status(400);
      throw new Error('Order is already cancelled');
    }

    if (order.orderStatus === 'delivered' || order.orderStatus === 'shipped') {
      res.status(400);
      throw new Error(`Cannot cancel order once it is ${order.orderStatus}. Please initiate a return instead.`);
    }

    // Atomically transition status before restoring stock to prevent double-restoration races
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, orderStatus: { $in: ['processing', 'confirmed'] } },
      { orderStatus: 'cancelled' },
      { new: true }
    );

    if (!updatedOrder) {
      res.status(400);
      throw new Error('Order cannot be cancelled or was already cancelled');
    }

    // Restore stock for all order items
    for (const item of updatedOrder.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      });
    }

    res.status(200).json({
      status: 'success',
      message: 'Order cancelled successfully and product inventory restored',
      data: {
        order: updatedOrder,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order to paid (for online payment / webhooks)
 * @route   PUT /api/orders/:id/pay
 * @access  Private
 */
const updateOrderToPaid = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const isOwner = order.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      res.status(403);
      throw new Error('Not authorized to update payment for this order');
    }

    order.isPaid = true;
    order.paidAt = new Date();
    order.paymentStatus = 'completed';
    order.paymentResult = {
      id: req.body.id || `PAY-${Date.now()}`,
      status: req.body.status || 'COMPLETED',
      update_time: req.body.update_time || new Date().toISOString(),
      email_address: req.body.email_address || req.user.email,
    };

    if (order.orderStatus === 'processing' || order.orderStatus === 'confirmed') {
      order.orderStatus = 'processing';
    }

    const updatedOrder = await order.save();

    res.status(200).json({
      status: 'success',
      message: 'Order marked as paid',
      data: {
        order: updatedOrder,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all orders (Admin only)
 * @route   GET /api/orders
 * @access  Private/Admin
 */
const getAllOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 15;
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.status) {
      query.orderStatus = req.query.status.toLowerCase();
    }
    if (req.query.isPaid !== undefined) {
      query.isPaid = req.query.isPaid === 'true';
    }

    const [total, orders] = await Promise.all([
      Order.countDocuments(query),
      Order.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email'),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        orders,
        total,
        page,
        pages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order status (Admin only)
 * @route   PUT /api/orders/:id/status
 * @access  Private/Admin
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['processing', 'confirmed', 'shipped', 'delivered', 'cancelled'];

    if (!status || !validStatuses.includes(status.toLowerCase())) {
      res.status(400);
      throw new Error(`Invalid order status. Must be one of: ${validStatuses.join(', ')}`);
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error('Order not found');
    }

    const newStatus = status.toLowerCase();
    const previousStatus = order.orderStatus;

    // If changing to cancelled, restore stock
    if (newStatus === 'cancelled' && previousStatus !== 'cancelled') {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        });
      }
    }

    // If changing from cancelled back to active, conditionally decrement stock with rollback
    if (previousStatus === 'cancelled' && newStatus !== 'cancelled') {
      const reDecremented = [];
      try {
        for (const item of order.items) {
          const updatedProd = await Product.findOneAndUpdate(
            { _id: item.product, stock: { $gte: item.quantity } },
            { $inc: { stock: -item.quantity } },
            { new: true }
          );
          if (!updatedProd) {
            res.status(400);
            throw new Error(
              `Cannot reactivate order: insufficient stock remaining for "${item.name}"`
            );
          }
          reDecremented.push(item);
        }
      } catch (err) {
        for (const rolledBack of reDecremented) {
          await Product.findByIdAndUpdate(rolledBack.product, {
            $inc: { stock: rolledBack.quantity },
          });
        }
        throw err;
      }
    }

    order.orderStatus = newStatus;

    if (newStatus === 'delivered') {
      order.isDelivered = true;
      order.deliveredAt = new Date();
      if (order.paymentMethod === 'cod') {
        order.isPaid = true;
        order.paidAt = new Date();
        order.paymentStatus = 'completed';
      }
    }

    const updatedOrder = await order.save();

    res.status(200).json({
      status: 'success',
      message: `Order status updated to "${newStatus}"`,
      data: {
        order: updatedOrder,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  updateOrderToPaid,
  getAllOrders,
  updateOrderStatus,
};

