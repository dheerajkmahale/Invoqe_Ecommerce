const Product = require('../models/Product');
const Category = require('../models/Category');

/**
 * @desc    Get all products with searching, filtering, sorting, and pagination
 * @route   GET /api/products
 * @access  Public
 */
const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const andConditions = [];

    // 1. Flexible Multi-Word Keyword Search (checks name, brand, description, and categoryName)
    if (req.query.search && req.query.search.trim()) {
      const cleanSearch = req.query.search.trim();
      const escapedFull = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const fullRegex = new RegExp(escapedFull, 'i');

      const terms = cleanSearch
        .split(/\s+/)
        .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .filter((t) => t.length > 2); // Filter out tiny words

      const termConditions = terms.map((term) => {
        const regex = new RegExp(term, 'i');
        return {
          $or: [
            { name: regex },
            { brand: regex },
            { description: regex },
            { categoryName: regex },
          ],
        };
      });

      andConditions.push({
        $or: [
          { name: fullRegex },
          { brand: fullRegex },
          { description: fullRegex },
          { categoryName: fullRegex },
          ...termConditions,
        ],
      });
    }

    // 2. Category filter (supports either slug or ObjectId)
    if (req.query.category && req.query.category !== 'all') {
      const catVal = req.query.category.trim();
      if (catVal.match(/^[0-9a-fA-F]{24}$/)) {
        andConditions.push({
          $or: [{ categorySlug: catVal.toLowerCase() }, { category: catVal }],
        });
      } else {
        andConditions.push({ categorySlug: catVal.toLowerCase() });
      }
    }

    // 3. Brand filter (supports single brand or comma-separated list of brands)
    if (req.query.brand && typeof req.query.brand === 'string' && req.query.brand !== 'all') {
      const brands = req.query.brand
        .split(',')
        .map((b) => b.trim())
        .filter(Boolean)
        .map((b) => new RegExp(`^${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));

      if (brands.length > 0) {
        andConditions.push({ brand: { $in: brands } });
      }
    }

    // 4. Price range filter
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      const priceCondition = {};
      if (req.query.minPrice !== undefined && req.query.minPrice !== '') {
        const minP = Number(req.query.minPrice);
        if (!isNaN(minP)) priceCondition.$gte = minP;
      }
      if (req.query.maxPrice !== undefined && req.query.maxPrice !== '') {
        const maxP = Number(req.query.maxPrice);
        if (!isNaN(maxP)) priceCondition.$lte = maxP;
      }
      if (Object.keys(priceCondition).length > 0) {
        andConditions.push({ price: priceCondition });
      }
    }

    // 5. Minimum customer rating filter
    if (req.query.rating) {
      const minRating = Number(req.query.rating);
      if (!isNaN(minRating) && minRating > 0) {
        andConditions.push({ rating: { $gte: minRating } });
      }
    }

    // 6. In-stock availability filter
    if (req.query.inStock === 'true' || req.query.inStock === true) {
      andConditions.push({ stock: { $gt: 0 } });
    }

    const query = andConditions.length > 0 ? { $and: andConditions } : {};

    // Sorting options
    let sortOptions = { createdAt: -1 };
    if (req.query.sort) {
      switch (req.query.sort) {
        case 'price-low':
        case 'price-asc':
          sortOptions = { price: 1 };
          break;
        case 'price-high':
        case 'price-desc':
          sortOptions = { price: -1 };
          break;
        case 'rating':
          sortOptions = { rating: -1, numReviews: -1 };
          break;
        case 'popular':
          sortOptions = { numReviews: -1, rating: -1 };
          break;
        case 'newest':
          sortOptions = { createdAt: -1 };
          break;
        default:
          sortOptions = { createdAt: -1 };
      }
    }

    const [total, products, distinctBrands] = await Promise.all([
      Product.countDocuments(query),
      Product.find(query)
        .populate('category', 'name slug')
        .sort(sortOptions)
        .skip(skip)
        .limit(limit),
      Product.distinct('brand'),
    ]);

    res.status(200).json({
      status: 'success',
      total,
      page,
      pages: Math.ceil(total / limit) || 1,
      limit,
      count: products.length,
      availableBrands: distinctBrands.filter(Boolean).sort(),
      data: {
        products,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all distinct product brands in catalog
 * @route   GET /api/products/brands
 * @access  Public
 */
const getBrands = async (req, res, next) => {
  try {
    const brands = await Product.distinct('brand');
    res.status(200).json({
      status: 'success',
      data: {
        brands: brands.filter(Boolean).sort(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name slug');

    if (!product) {
      res.status(404);
      throw new Error(`Product not found with identifier [${req.params.id}]`);
    }

    res.status(200).json({
      status: 'success',
      data: {
        product,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get featured products
 * @route   GET /api/products/featured
 * @access  Public
 */
const getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isFeatured: true })
      .populate('category', 'name slug')
      .limit(8);

    res.status(200).json({
      status: 'success',
      count: products.length,
      data: {
        products,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get trending products
 * @route   GET /api/products/trending
 * @access  Public
 */
const getTrendingProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isTrending: true })
      .populate('category', 'name slug')
      .limit(8);

    res.status(200).json({
      status: 'success',
      count: products.length,
      data: {
        products,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new product
 * @route   POST /api/products
 * @access  Private/Admin
 */
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      brand,
      price,
      originalPrice,
      category,
      categorySlug,
      categoryName,
      thumbnail,
      images,
      stock,
      specifications,
      features,
      badge,
      isFeatured,
      isTrending,
    } = req.body;

    if (!name || !description || !brand || price === undefined || !thumbnail) {
      res.status(400);
      throw new Error('Please provide name, description, brand, price, and thumbnail');
    }

    // Resolve category details
    let resolvedCategory = category;
    let resolvedSlug = categorySlug || 'general';
    let resolvedName = categoryName || 'General';

    if (category) {
      const catDoc = await Category.findById(category);
      if (catDoc) {
        resolvedSlug = catDoc.slug;
        resolvedName = catDoc.name;
      }
    } else if (categorySlug) {
      const catDoc = await Category.findOne({ slug: categorySlug.toLowerCase() });
      if (catDoc) {
        resolvedCategory = catDoc._id;
        resolvedSlug = catDoc.slug;
        resolvedName = catDoc.name;
      }
    }

    const product = await Product.create({
      name: name.trim(),
      description,
      brand: brand.trim(),
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : Number(price),
      category: resolvedCategory,
      categorySlug: resolvedSlug,
      categoryName: resolvedName,
      thumbnail,
      images: images && images.length > 0 ? images : [thumbnail],
      stock: stock !== undefined ? Number(stock) : 10,
      specifications: specifications || [],
      features: features || [],
      badge: badge || '',
      isFeatured: !!isFeatured,
      isTrending: !!isTrending,
    });

    res.status(201).json({
      status: 'success',
      message: 'Product created successfully',
      data: {
        product,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update existing product
 * @route   PUT /api/products/:id
 * @access  Private/Admin
 */
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const fields = [
      'name',
      'description',
      'brand',
      'price',
      'originalPrice',
      'category',
      'categorySlug',
      'categoryName',
      'thumbnail',
      'images',
      'stock',
      'specifications',
      'features',
      'badge',
      'isFeatured',
      'isTrending',
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    // Keep category reference, slug, and name synchronized if category changed
    if (req.body.category) {
      const catDoc = await Category.findById(req.body.category);
      if (catDoc) {
        product.category = catDoc._id;
        product.categorySlug = catDoc.slug;
        product.categoryName = catDoc.name;
      }
    } else if (req.body.categorySlug) {
      const catDoc = await Category.findOne({ slug: req.body.categorySlug.toLowerCase() });
      if (catDoc) {
        product.category = catDoc._id;
        product.categorySlug = catDoc.slug;
        product.categoryName = catDoc.name;
      }
    }

    const updatedProduct = await product.save();

    res.status(200).json({
      status: 'success',
      message: 'Product updated successfully',
      data: {
        product: updatedProduct,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete product
 * @route   DELETE /api/products/:id
 * @access  Private/Admin
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).json({
      status: 'success',
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getBrands,
  getProductById,
  getFeaturedProducts,
  getTrendingProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
