const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { connectDB } = require('../config/db');

dotenv.config();

const INITIAL_CATEGORIES = [
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'High performance laptops, audio gear, smartphones and smart gadgets',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    icon: 'Laptop',
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    description: 'Trending athletic wear, classic denim, and footwear from top brands',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80',
    icon: 'Shirt',
  },
  {
    name: 'Home & Kitchen',
    slug: 'home',
    description: 'Premium cordless vacuums, espresso makers, and modern home essentials',
    image: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=600&q=80',
    icon: 'Home',
  },
  {
    name: 'Beauty',
    slug: 'beauty',
    description: 'Luxury recovery serums, skincare, and designer colognes',
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=600&q=80',
    icon: 'Sparkle',
  },
  {
    name: 'Sports',
    slug: 'sports',
    description: 'AMOLED GPS runners, dumbbells, and high-performance workout gear',
    image: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=600&q=80',
    icon: 'Dumbbell',
  },
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Smartwatches, polarized sunglasses, and luxury timepieces',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    icon: 'Watch',
  },
];

const INITIAL_PRODUCTS = [
  {
    name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
    brand: 'Sony',
    categorySlug: 'electronics',
    price: 26990,
    originalPrice: 34990,
    rating: 4.8,
    numReviews: 2480,
    stock: 14,
    badge: 'Best Seller',
    isFeatured: true,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Industry-leading noise cancellation optimized to you; Magnificent sound quality, engineered to perfection with the Integrated Processor V1; Crystal clear hands-free calling with 4 beamforming microphones.',
    features: [
      'Industry-leading noise canceling with Auto NC Optimizer',
      'Up to 30-hour battery life with quick charge (3 min charge for 3 hours playback)',
      'Ultra-comfortable, lightweight design with soft fit leather',
      'Multipoint connection lets you switch quickly between devices',
    ],
    specifications: [
      { key: 'Driver Unit', value: '30mm' },
      { key: 'Frequency Response', value: '4Hz - 40,000Hz' },
      { key: 'Battery Life', value: 'Up to 30 hours' },
      { key: 'Weight', value: '250 grams' },
    ],
  },
  {
    name: 'Apple MacBook Air M3 (13.6-inch, 16GB Unified Memory, 512GB SSD)',
    brand: 'Apple',
    categorySlug: 'electronics',
    price: 124900,
    originalPrice: 134900,
    rating: 4.9,
    numReviews: 1420,
    stock: 8,
    badge: 'Apple Intelligence',
    isFeatured: true,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Supercharged by M3 chip, the MacBook Air is an impossibly thin laptop that lets you work, play or create anything anywhere. Striking Liquid Retina display supports 1 billion colors.',
    features: [
      'Apple M3 8-core CPU and 10-core GPU',
      'Liquid Retina display with 500 nits brightness and P3 wide color',
      'Silent, fanless design for whisper-quiet performance',
      'MagSafe 3 charging port, two Thunderbolt ports, headphone jack',
    ],
    specifications: [
      { key: 'Processor', value: 'Apple M3 Chip' },
      { key: 'RAM', value: '16GB Unified Memory' },
      { key: 'Storage', value: '512GB SSD' },
      { key: 'Display', value: '13.6-inch Liquid Retina' },
    ],
  },
  {
    name: 'Nike Air Max 270 React Athletic Running Shoes',
    brand: 'Nike',
    categorySlug: 'fashion',
    price: 9495,
    originalPrice: 13995,
    rating: 4.6,
    numReviews: 875,
    stock: 22,
    badge: '32% OFF',
    isFeatured: true,
    isTrending: false,
    thumbnail: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      "Nike's first lifestyle Air unit meets the softest, smoothest and most resilient foam in Nike React foam. The design draws inspiration from the Air Max pantheon.",
    features: [
      'Max Air 270 unit delivers unrivaled, all-day comfort',
      'Nike React technology provides an extremely smooth ride',
      'Woven and synthetic fabric on the upper provides a lightweight fit',
    ],
    specifications: [
      { key: 'Material', value: 'Synthetic & Mesh Upper' },
      { key: 'Closure', value: 'Lace-Up' },
      { key: 'Sole', value: 'Rubber with Air Cushioning' },
    ],
  },
  {
    name: 'Dyson V12 Detect Slim Cordless Vacuum Cleaner',
    brand: 'Dyson',
    categorySlug: 'home',
    price: 42900,
    originalPrice: 55900,
    rating: 4.7,
    numReviews: 630,
    stock: 5,
    badge: 'Hot Deal',
    isFeatured: true,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Dyson’s lightest intelligent cordless vacuum with laser illumination. Laser Slim Fluffy cleaner head reveals invisible dust on hard floors.',
    features: [
      'Laser reveals microscopic dust',
      'A piezo sensor continuously sizes and counts dust particles',
      'Up to 60 minutes of run time',
    ],
    specifications: [
      { key: 'Suction Power', value: '150 AW' },
      { key: 'Bin Volume', value: '0.35 L' },
      { key: 'Charge Time', value: '4 hours' },
    ],
  },
  {
    name: 'Fossil Gen 6 Smartwatch Stainless Steel with Alexa Built-in',
    brand: 'Fossil',
    categorySlug: 'accessories',
    price: 16995,
    originalPrice: 24995,
    rating: 4.4,
    numReviews: 412,
    stock: 19,
    badge: 'Special Price',
    isFeatured: false,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Fast performance, rapid 30-minute charging, SpO2 sensor, continuous heart rate tracking and stylish smoke stainless steel mesh bracelet.',
    features: [
      'Qualcomm Snapdragon Wear 4100+ platform',
      'Charge up to 80% in just over 30 minutes',
      'Blood Oxygen & Cardio Level Monitoring',
    ],
    specifications: [
      { key: 'Case Size', value: '44mm' },
      { key: 'Operating System', value: 'Wear OS by Google' },
      { key: 'Water Resistance', value: '3 ATM' },
    ],
  },
  {
    name: 'Estee Lauder Advanced Night Repair Synchronized Multi-Recovery Serum (50ml)',
    brand: 'Estee Lauder',
    categorySlug: 'beauty',
    price: 7800,
    originalPrice: 9200,
    rating: 4.9,
    numReviews: 1850,
    stock: 25,
    badge: 'Top Rated',
    isFeatured: true,
    isTrending: false,
    thumbnail: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Harness the restorative power of night. Deep- and fast-penetrating face serum reduces the look of multiple signs of aging.',
    features: [
      'Fast visible repair and youth-generating power',
      '72-hour hydration with hyaluronic acid',
      'Oil-free and non-acnegenic',
    ],
    specifications: [
      { key: 'Volume', value: '50ml' },
      { key: 'Skin Type', value: 'All Skin Types' },
      { key: 'Formulation', value: 'Serum' },
    ],
  },
  {
    name: 'Garmin Forerunner 265 GPS Running Smartwatch with AMOLED Display',
    brand: 'Garmin',
    categorySlug: 'sports',
    price: 44990,
    originalPrice: 49990,
    rating: 4.8,
    numReviews: 320,
    stock: 9,
    badge: 'Pro Athlete',
    isFeatured: false,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1576243345690-4e4b79b63288?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Train brilliantly with the Forerunner 265 GPS running smartwatch. Colorful AMOLED touchscreen display and detailed training metrics.',
    features: [
      'Brilliant 1.3-inch AMOLED touchscreen display',
      'Up to 13 days of battery life',
      'Multi-band GNSS with SatIQ technology',
    ],
    specifications: [
      { key: 'Display Size', value: '1.3 inch AMOLED' },
      { key: 'Battery Life', value: 'Up to 13 days' },
      { key: 'Water Rating', value: '5 ATM' },
    ],
  },
  {
    name: 'Levi’s Men’s 511 Slim Fit Premium Stretch Denim Jeans',
    brand: "Levi's",
    categorySlug: 'fashion',
    price: 2799,
    originalPrice: 4599,
    rating: 4.5,
    numReviews: 950,
    stock: 30,
    badge: '39% OFF',
    isFeatured: false,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'A modern slim with room to move, the 511 Slim Fit Stretch Jeans sit below the waist with a slim fit from hip to ankle.',
    features: [
      'Slim throughout the thigh and leg opening',
      'Advanced stretch for maximum flexibility',
      'Signature leather brand patch',
    ],
    specifications: [
      { key: 'Fit', value: 'Slim Fit' },
      { key: 'Fabric', value: '99% Cotton, 1% Elastane' },
    ],
  },
  {
    name: 'Nespresso VertuoPlus Coffee & Espresso Machine by Breville',
    brand: 'Nespresso',
    categorySlug: 'home',
    price: 17490,
    originalPrice: 22990,
    rating: 4.7,
    numReviews: 540,
    stock: 12,
    badge: 'Chef Choice',
    isFeatured: false,
    isTrending: false,
    thumbnail: 'https://images.unsplash.com/photo-1517668808822-9ebb02ae2a0e?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1517668808822-9ebb02ae2a0e?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Experience freshly brewed coffee with a rich crema using Centrifusion technology. Fast 20-second heat-up.',
    features: [
      'Centrifusion extraction technology spins up to 7,000 rpm',
      'Brews 5 cup sizes from Espresso to Alto',
      'Automatic capsule ejection',
    ],
    specifications: [
      { key: 'Water Tank Capacity', value: '40 oz' },
      { key: 'Heat-up Time', value: '20-25 seconds' },
    ],
  },
  {
    name: 'Ray-Ban Classic Polarized Aviator Sunglasses (Gold/Green)',
    brand: 'Ray-Ban',
    categorySlug: 'accessories',
    price: 8990,
    originalPrice: 11590,
    rating: 4.8,
    numReviews: 1100,
    stock: 18,
    badge: 'Iconic',
    isFeatured: true,
    isTrending: false,
    thumbnail: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Originally designed for aviators in 1937, Ray-Ban Aviators combine styling with high performance polarized lenses.',
    features: [
      '100% UV400 protective polarized crystal lenses',
      'Durable lightweight metal frame',
      'Adjustable silicone nose pads',
    ],
    specifications: [
      { key: 'Frame Material', value: 'Metal (Gold)' },
      { key: 'Lens Technology', value: 'Polarized Crystal Green' },
    ],
  },
  {
    name: 'Bowflex SelectTech 552 Adjustable Dumbbells (Pair)',
    brand: 'Bowflex',
    categorySlug: 'sports',
    price: 35990,
    originalPrice: 44990,
    rating: 4.9,
    numReviews: 760,
    stock: 7,
    badge: 'Home Gym',
    isFeatured: true,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Replaces up to 15 pairs of dumbbells with a turn of a dial. Adjusts from 5 to 52.5 lbs in 2.5 lb increments.',
    features: [
      'Selector dial system changes weights easily',
      'Durable molding for quiet workouts',
      'Versatile total body training',
    ],
    specifications: [
      { key: 'Weight Range', value: '5 to 52.5 lbs per dumbbell' },
      { key: 'Settings', value: '15 weight settings' },
    ],
  },
  {
    name: 'Dior Sauvage Eau De Parfum Luxury Fragrance for Men (100ml)',
    brand: 'Dior',
    categorySlug: 'beauty',
    price: 11900,
    originalPrice: 13500,
    rating: 4.9,
    numReviews: 2190,
    stock: 20,
    badge: 'Bestseller',
    isFeatured: true,
    isTrending: true,
    thumbnail: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80',
    ],
    description:
      'Sauvage Eau de Parfum unfurls a powerful and noble trail, bursting with juicy Calabrian bergamot and sensual vanilla absolute.',
    features: [
      'Top note: Reggio di Calabria Bergamot',
      'Heart note: Sichuan Pepper, Star Anise, Nutmeg',
      'Base note: Papua New Guinean Vanilla Absolute',
    ],
    specifications: [
      { key: 'Volume', value: '100ml' },
      { key: 'Fragrance Family', value: 'Warm & Spicy' },
    ],
  },
];

const seedCatalog = async () => {
  try {
    await connectDB();
    console.log('[Seed Catalog] Seeding categories and products in MongoDB...');

    // 1. Clear existing products and categories
    await Product.deleteMany({});
    await Category.deleteMany({});
    console.log('[Seed Catalog] Cleared existing products and categories.');

    // 2. Insert categories
    const createdCategories = await Category.insertMany(INITIAL_CATEGORIES);
    console.log(`[Seed Catalog] Inserted ${createdCategories.length} categories.`);

    const categoryMap = {};
    createdCategories.forEach((cat) => {
      categoryMap[cat.slug] = cat;
    });

    // 3. Insert products with category references
    const productsToInsert = INITIAL_PRODUCTS.map((prod) => {
      const cat = categoryMap[prod.categorySlug];
      return {
        ...prod,
        category: cat ? cat._id : null,
        categoryName: cat ? cat.name : 'General',
      };
    });

    const createdProducts = await Product.insertMany(productsToInsert);
    console.log(`[Seed Catalog] Inserted ${createdProducts.length} products with category relationships.`);

    console.log('[Seed Catalog] Catalog seed completed successfully!');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`[Seed Catalog Error]: ${error.message}`);
    process.exit(1);
  }
};

seedCatalog();

