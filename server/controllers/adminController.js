const Order = require('../models/Order');
const Product = require('../models/Product');
const Category = require('../models/Category');
const User = require('../models/User');

/**
 * @desc    Get comprehensive platform analytics & KPI metrics for Admin Dashboard
 * @route   GET /api/admin/analytics
 * @access  Private/Admin
 */
const getAdminAnalytics = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalProducts,
      totalCategories,
      outOfStockCount,
      lowStockProducts,
      orderTotalsAgg,
      orderStatusAgg,
      monthlyTrendAgg,
      categoryPerformanceAgg,
      topProductsAgg,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments({}),
      User.countDocuments({ role: 'customer' }),
      Product.countDocuments({}),
      Category.countDocuments({}),
      Product.countDocuments({ stock: { $lte: 0 } }),
      Product.find({ stock: { $lte: 5 } })
        .select('name brand stock price thumbnail categoryName')
        .sort({ stock: 1 })
        .limit(8),

      // Total Orders & Revenue (exclude cancelled orders from revenue)
      Order.aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            grossRevenue: {
              $sum: {
                $cond: [{ $ne: ['$orderStatus', 'cancelled'] }, '$totalPrice', 0],
              },
            },
            paidRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$orderStatus', 'cancelled'] },
                      { $eq: ['$isPaid', true] },
                    ],
                  },
                  '$totalPrice',
                  0,
                ],
              },
            },
            activeOrdersCount: {
              $sum: {
                $cond: [{ $ne: ['$orderStatus', 'cancelled'] }, 1, 0],
              },
            },
          },
        },
      ]),

      // Breakdown by orderStatus
      Order.aggregate([
        {
          $group: {
            _id: '$orderStatus',
            count: { $sum: 1 },
            revenue: { $sum: '$totalPrice' },
          },
        },
      ]),

      // Revenue & orders over the last 6 months
      Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(new Date().setMonth(new Date().getMonth() - 5, 1)),
            },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            revenue: {
              $sum: {
                $cond: [{ $ne: ['$orderStatus', 'cancelled'] }, '$totalPrice', 0],
              },
            },
            orders: { $sum: 1 },
          },
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),

      // Category catalog + inventory breakdown
      Product.aggregate([
        {
          $group: {
            _id: '$categoryName',
            slug: { $first: '$categorySlug' },
            productCount: { $sum: 1 },
            totalStock: { $sum: '$stock' },
            avgPrice: { $avg: '$price' },
          },
        },
        { $sort: { productCount: -1 } },
      ]),

      // Top selling products from non-cancelled orders
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'cancelled' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name: { $first: '$items.name' },
            image: { $first: '$items.image' },
            unitsSold: { $sum: '$items.quantity' },
            revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
          },
        },
        { $sort: { unitsSold: -1, revenue: -1 } },
        { $limit: 5 },
      ]),

      // Recent 6 platform orders
      Order.find({})
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('user', 'name email')
        .select('_id user totalPrice orderStatus paymentMethod isPaid createdAt trackingNumber items'),
    ]);

    const summaryRaw = orderTotalsAgg[0] || {
      totalOrders: 0,
      grossRevenue: 0,
      paidRevenue: 0,
      activeOrdersCount: 0,
    };

    const avgOrderValue =
      summaryRaw.activeOrdersCount > 0
        ? Math.round(summaryRaw.grossRevenue / summaryRaw.activeOrdersCount)
        : 0;

    // Normalize status breakdown for all 5 statuses
    const statuses = ['processing', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    const statusMap = new Map(orderStatusAgg.map((item) => [item._id, item]));
    const orderStatusBreakdown = statuses.map((status) => {
      const entry = statusMap.get(status);
      return {
        status,
        label: status.charAt(0).toUpperCase() + status.slice(1),
        count: entry ? entry.count : 0,
        revenue: entry ? entry.revenue : 0,
      };
    });

    // Build continuous 6-month timeline for Recharts
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const trendMap = new Map(
      monthlyTrendAgg.map((m) => [`${m._id.year}-${m._id.month}`, m])
    );

    const revenueTrend = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const match = trendMap.get(key);
      revenueTrend.push({
        month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
        revenue: match ? match.revenue : 0,
        orders: match ? match.orders : 0,
      });
    }

    const categoryBreakdown = categoryPerformanceAgg.map((cat) => ({
      name: cat._id || 'General',
      slug: cat.slug || 'general',
      products: cat.productCount,
      stock: cat.totalStock,
      avgPrice: Math.round(cat.avgPrice || 0),
    }));

    res.status(200).json({
      status: 'success',
      data: {
        summary: {
          totalRevenue: summaryRaw.grossRevenue,
          paidRevenue: summaryRaw.paidRevenue,
          totalOrders: summaryRaw.totalOrders,
          activeOrders: summaryRaw.activeOrdersCount,
          avgOrderValue,
          totalProducts,
          totalCategories,
          totalUsers,
          totalCustomers,
          outOfStockCount,
          lowStockCount: lowStockProducts.length,
        },
        orderStatusBreakdown,
        revenueTrend,
        categoryBreakdown,
        topProducts: topProductsAgg,
        lowStockProducts,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all categories (including inactive) with product counts for Admin
 * @route   GET /api/admin/categories
 * @access  Private/Admin
 */
const getAdminCategories = async (req, res, next) => {
  try {
    const [categories, productCounts] = await Promise.all([
      Category.find({}).sort({ name: 1 }),
      Product.aggregate([
        {
          $group: {
            _id: '$categorySlug',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const countMap = new Map(productCounts.map((c) => [c._id, c.count]));
    const enriched = categories.map((cat) => ({
      ...cat.toObject(),
      productCount: countMap.get(cat.slug) || 0,
    }));

    res.status(200).json({
      status: 'success',
      count: enriched.length,
      data: {
        categories: enriched,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminAnalytics,
  getAdminCategories,
};
