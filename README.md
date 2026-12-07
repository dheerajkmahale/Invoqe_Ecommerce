# Invoqe — Full-Stack MERN E-Commerce Platform

A production-oriented, full-stack e-commerce web application built with **MongoDB, Express.js, React 19, and Node.js**. Designed with an Amazon/Flipkart-inspired storefront and a dedicated Role-Based Access Control (RBAC) Admin Console, featuring URL-synchronized catalog discovery, persistent guest-to-user cart & wishlist synchronization, atomic stock-safe checkout, order tracking, verified-purchase product reviews, and interactive sales analytics.

---

## Live Deployment

- **Live Storefront (Vercel):** [https://invoqe-ecommerce.vercel.app](https://invoqe-ecommerce.vercel.app)
- **Live Backend API (Render):** [https://invoqe-ecommerce.onrender.com](https://invoqe-ecommerce.onrender.com)
- **Health Check Endpoint:** [https://invoqe-ecommerce.onrender.com/api/health](https://invoqe-ecommerce.onrender.com/api/health) *(See [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment setup)*

---

## Key Features

### Customer Storefront
- **Curated Homepage & Department Bar:** Auto-rotating promotional hero slider, visual department tiles, trending items, best sellers, and recommended products.
- **Live Product Discovery & URL-Synced Filtering:** Multi-term full-text search across product names, brands, and descriptions; dynamic category filtering; multi-brand selection; price range slider; customer rating threshold (`4★+`, `3★+`); in-stock filter; multi-option sorting; and numbered pagination synchronized with URL query parameters (`/products?category=electronics&minPrice=10000&sort=price-low&page=1`).
- **Product Detail Showcase:** Multi-angle image gallery, discount badges, technical specifications table, quantity stepper, related products, and live ratings.
- **Hybrid Guest-to-User Cart & Wishlist:** Unauthenticated visitors persist items in `localStorage` (`invoqe_guest_cart`, `invoqe_guest_wishlist`). Upon login, items automatically merge into MongoDB while enforcing live catalog stock limits and server-side pricing.
- **Checkout & Order Tracking:** Shipping address auto-fill from user profile, promotional discount codes (`INVOQE10`, `FESTIVE20`), atomic stock validation, and step-by-step parcel tracking (`Processing` → `Confirmed` → `Shipped` → `Delivered` / `Cancelled`).
- **Verified-Purchase Reviews & Ratings:** Server-verified buyer badges (awarded only when a user has a `delivered` order containing the product), 5★–1★ distribution breakdown, review sorting (`Newest`, `Highest Rated`, `Most Helpful`), helpfulness voting, and automatic MongoDB rating recalculation.

### Admin Console (`/admin`)
- **Role-Based Access Control (RBAC):** Protected client routes (`AdminRoute`) and server middleware (`protect` + `admin`) with self-demotion and self-deletion safeguards.
- **Interactive Analytics Dashboard:** Powered by **Recharts** — KPI cards (gross/paid revenue, total & average order value, users, products), 6-month revenue trajectory (`AreaChart`), order status distribution (`PieChart`), catalog stock by category (`BarChart`), low-stock watchlist (`stock <= 5`), top-selling products, and recent orders.
- **Catalog, Category, Order & Customer Management:** Full product CRUD with specifications and featured/trending flags, category management (active/hidden visibility toggles and live SKU counts), order inspection & status transitions with automatic stock restoration on cancellation, and user role administration.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router DOM v7, Axios, Lucide React, Recharts, `react-hot-toast` |
| **Backend** | Node.js, Express.js, Mongoose ODM, JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| **Database & Media** | MongoDB Atlas, Cloudinary (`cloudinary` v2 + `multer` memory storage), Razorpay SDK |
| **Security & Hardening** | `helmet`, `express-rate-limit`, `trust proxy`, strict environment-aware CORS, NoSQL operator type guards, regex escaping, atomic inventory updates |

---

## System & Folder Architecture

```text
Invoqe_Ecommerce/
├── client/                         # React 19 + Vite + Tailwind CSS Frontend
│   ├── public/
│   │   └── _redirects              # Netlify SPA fallback routing
│   ├── src/
│   │   ├── admin/                  # Lazy-loaded Admin Console (Dashboard, Products, Categories, Orders, Customers)
│   │   ├── components/             # Reusable UI (Navbar, CategoryBar, ProductCard, ProductReviews, Route Guards, Skeletons)
│   │   ├── context/                # AuthContext, CartContext, WishlistContext
│   │   ├── pages/                  # Customer pages (Home, Products, Detail, Cart, Wishlist, Checkout, Orders, Profile, Auth)
│   │   ├── services/               # Axios client with JWT interceptors & modular API wrappers
│   │   └── App.jsx                 # Route definitions with React.lazy() code-splitting
│   ├── .env.example
│   ├── vercel.json                 # Vercel SPA rewrite rules
│   └── package.json
├── server/                         # Node.js + Express MVC REST API
│   ├── config/                     # MongoDB connection & Cloudinary v2 upload stream helper
│   ├── controllers/                # Business logic (auth, product, category, cart, wishlist, order, review, admin)
│   ├── middleware/                 # JWT auth, Admin RBAC, 404 & centralized error handlers
│   ├── models/                     # Mongoose schemas: User, Product, Category, Cart, Wishlist, Order, Review
│   ├── routes/                     # Modular Express routers mounted under /api/*
│   ├── test/                       # 8 automated integration & security test suites (129 tests)
│   ├── utils/                      # JWT generator, admin seeder (seedAdmin.js), catalog seeder (seedData.js)
│   ├── .env.example
│   ├── server.js                   # Express bootstrap, Helmet, CORS, rate limiter & health endpoint
│   └── package.json
├── docs/
│   └── screenshots/                # Application screenshots for documentation
├── DEMO_GUIDE.md                   # Screenshot capture checklist & 3–5 min demo walkthrough script
├── DEPLOYMENT.md                   # Production deployment guide (MongoDB Atlas, Render/Railway, Vercel/Netlify)
├── package.json                    # Monorepo scripts (concurrently)
└── README.md
```

### Mongoose Data Models (7 Collections)
1. **`User`**: Name, validated unique email, `bcryptjs`-hashed password (`select: false`), `role` (`customer` | `admin`), phone, shipping address, avatar.
2. **`Product`**: Name, description, brand, selling `price`, `originalPrice`, category ref + slug/name, thumbnail & gallery images, `stock`, server-aggregated `rating` & `numReviews`, features, specifications, text/filter indexes.
3. **`Category`**: Name, unique URL slug, description, image, icon key, `isActive` storefront visibility flag.
4. **`Cart`**: User-unique shopping cart referencing products with quantities and server-synced unit prices.
5. **`Wishlist`**: User-unique saved product ObjectId references.
6. **`Order`**: Line-item price snapshots, shipping address, normalized payment method (`card`, `cod`, `razorpay`, `upi`), payment status, `orderStatus` lifecycle, `trackingNumber`, `isPaid`/`isDelivered` timestamps.
7. **`Review`**: Unique `(product, user)` compound index, 1–5 star `rating`, `comment`, server-computed `isVerifiedPurchase`, and `helpfulVotes` / `helpfulCount`.

### Security & RBAC Controls
- JWT authentication supporting both `Authorization: Bearer <token>` and `httpOnly` cookies (`secure` and `sameSite: 'none'` in production).
- Strict `JWT_SECRET` enforcement when `NODE_ENV=production` (`server/utils/generateToken.js`).
- Public registration strictly pins `role: 'customer'`; admin operations enforced via `protect` + `admin` middleware.
- Type guards against NoSQL operator payloads in auth, regex-escaped search/brand filters, Helmet security headers, CORS allowlisting, and `/api` rate limiting (`500 req / 15 min` behind `trust proxy`).

---

## Local Setup & Installation

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy the example templates and populate your local values:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
For local MongoDB development, set `NODE_ENV=development`, `MONGODB_URI=mongodb://127.0.0.1:27017/invoqe_ecommerce`, `CLIENT_URL=http://localhost:5173`, and `VITE_API_URL=http://localhost:5000/api`.

### 3. Seed Initial Admin & Sample Catalog
```bash
npm run seed:admin --prefix server
npm run seed:data --prefix server
```

### 4. Start Both Servers Concurrently
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000` (`http://localhost:5000/api/health`)

---

## Environment Variables Reference

### Backend (`server/.env`)
| Variable | Required | Purpose | Example Placeholder |
| --- | --- | --- | --- |
| `PORT` | No | Express HTTP listening port (default `5000`) | `5000` |
| `NODE_ENV` | Yes | Runtime mode (`development` or `production`) | `development` |
| `MONGODB_URI` | Yes | MongoDB Atlas or local MongoDB URI | `mongodb+srv://<user>:<pass>@cluster.mongodb.net/invoqe_ecommerce` |
| `JWT_SECRET` | Yes (Prod) | Signing key for JWTs (32+ chars in production) | `<random-32-char-secret>` |
| `JWT_EXPIRE` | No | Token expiration duration (default `7d`) | `7d` |
| `CLIENT_URL` | Yes | Comma-separated allowed CORS origin(s) | `http://localhost:5173` |
| `CLOUDINARY_CLOUD_NAME` | Optional | Cloudinary cloud name for image uploads | `<cloudinary-cloud-name>` |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary API key | `<cloudinary-api-key>` |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary API secret | `<cloudinary-api-secret>` |
| `RAZORPAY_KEY_ID` | Optional | Razorpay key ID | `<razorpay-key-id>` |
| `RAZORPAY_KEY_SECRET` | Optional | Razorpay secret key | `<razorpay-key-secret>` |
| `ADMIN_NAME` | Seeding | Initial admin display name (`seed:admin`) | `Invoqe Administrator` |
| `ADMIN_EMAIL` | Seeding | Initial admin email (`seed:admin`) | `admin@yourdomain.com` |
| `ADMIN_PASSWORD` | Seeding | Initial admin password (`seed:admin`) | `<strong-admin-password>` |

### Frontend (`client/.env`)
| Variable | Required | Purpose | Example Placeholder |
| --- | --- | --- | --- |
| `VITE_API_URL` | Yes | Base URL of the Express `/api` endpoint | `http://localhost:5000/api` |

---

## REST API Documentation

### System & Auth
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API status, environment, MongoDB state, uptime |
| `POST` | `/api/auth/register` | Public | Register customer account (`role: 'customer'`) |
| `POST` | `/api/auth/login` | Public | Authenticate user, issue JWT + cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Customer | Fetch authenticated user profile |
| `PUT` | `/api/auth/profile` | Customer | Update name, phone, avatar, and address |
| `PUT` | `/api/auth/change-password` | Customer | Verify current password and update password |

### Catalog (`Products` & `Categories`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/products` | Public | Search, filter (`category`, `brand`, `minPrice`, `maxPrice`, `rating`, `inStock`), sort, paginate |
| `GET` | `/api/products/brands` | Public | List distinct product brands |
| `GET` | `/api/products/featured` | Public | Fetch featured homepage products |
| `GET` | `/api/products/trending` | Public | Fetch trending homepage products |
| `GET` | `/api/products/:id` | Public | Fetch single product details |
| `POST` / `PUT` / `DELETE` | `/api/products` / `/:id` | Admin | Create, update, or delete catalog products |
| `GET` | `/api/categories` / `/:slug` | Public | Fetch active categories or category by slug |
| `POST` / `PUT` / `DELETE` | `/api/categories` / `/:id` | Admin | Create, update, or delete categories |

### Cart & Wishlist
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/cart` | Customer | Retrieve server-validated cart & totals |
| `POST` | `/api/cart` | Customer | Add product to cart with stock enforcement |
| `POST` | `/api/cart/sync` | Customer | Merge guest `localStorage` cart after login |
| `PUT` / `DELETE` | `/api/cart/:productId` | Customer | Update item quantity or remove line item |
| `DELETE` | `/api/cart` | Customer | Empty user cart |
| `GET` / `POST` / `DELETE` | `/api/wishlist` | Customer | Get, add to, or clear wishlist |
| `POST` | `/api/wishlist/toggle` | Customer | Atomically add/remove wishlist item |
| `POST` | `/api/wishlist/sync` | Customer | Merge guest wishlist on login |
| `DELETE` | `/api/wishlist/:productId` | Customer | Remove single product from wishlist |

### Orders & Reviews
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/orders` | Customer | Create order with coupon, live pricing & atomic stock decrement |
| `GET` | `/api/orders/my-orders` | Customer | List authenticated customer's orders (filterable by status) |
| `GET` | `/api/orders/:id` | Owner / Admin | Inspect order details with ownership check |
| `PUT` | `/api/orders/:id/cancel` | Owner / Admin | Cancel pre-shipment order and restore stock |
| `PUT` | `/api/orders/:id/pay` | Owner / Admin | Record online payment completion |
| `GET` | `/api/orders` | Admin | List all platform orders |
| `PUT` | `/api/orders/:id/status` | Admin | Update fulfillment status (`processing` → `delivered` / `cancelled`) |
| `GET` | `/api/reviews/product/:productId` | Public | Fetch reviews (`sort=newest\|highest\|helpful`) & star distribution |
| `POST` | `/api/reviews` | Customer | Submit unique review with server-verified purchase check |
| `PUT` / `DELETE` | `/api/reviews/:reviewId` | Author | Edit/delete own review and recalculate product rating |
| `POST` | `/api/reviews/:reviewId/helpful` | Customer | Vote another shopper's review as helpful (one per user) |

### Admin Operations (`/api/admin` & `/api/users`)
| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/admin/analytics` | Admin | Revenue, order mix, 6-month trend, category stock, low-stock alerts |
| `GET` | `/api/admin/categories` | Admin | List all categories (including hidden) with SKU counts |
| `GET` / `PUT` / `DELETE` | `/api/admin/users` / `/:id/role` / `/:id` | Admin | User directory, role changes, and account deletion (mirrored on `/api/users`) |
| `GET` / `PUT` | `/api/admin/orders` / `/:id/status` | Admin | Admin order listing and status management |
| `POST` / `PUT` / `DELETE` | `/api/admin/products` / `/:id` | Admin | Admin product CRUD endpoints |

---

## Testing & Quality Verification

Run the automated backend integration & security test suites (requires local MongoDB running):

```bash
node server/test/authTest.js
node server/test/productCategoryTest.js
node server/test/productSearchFilterTest.js
node server/test/cartWishlistTest.js
node server/test/orderTest.js
node server/test/adminTest.js
node server/test/reviewTest.js
node server/test/securityAuditTest.js
```

Run frontend static lint and production build:

```bash
npm run lint --prefix client
npm run build --prefix client
```

---

## Screenshots & Deployment

Capture screenshots into [`docs/screenshots/`](docs/screenshots/) following [`DEMO_GUIDE.md`](DEMO_GUIDE.md):

| View | Target Path | Description |
| --- | --- | --- |
| Storefront Homepage | `docs/screenshots/01-homepage.png` | Hero banner, category grid, featured & trending cards |
| Product Discovery | `docs/screenshots/02-product-listing.png` | Multi-filter sidebar, URL-synced search, responsive product grid |
| Product Detail & Verified Reviews | `docs/screenshots/03-product-reviews.png` | Image gallery, star breakdown, Verified Purchase badge, review form |
| Cart & Checkout | `docs/screenshots/04-cart-checkout.png` | Promo code summary, address form, payment method selection |
| Order Tracking | `docs/screenshots/05-orders-tracking.png` | Status filter tabs, `INVOQE-*` tracking number, cancellation controls |
| Admin Analytics Dashboard | `docs/screenshots/06-admin-dashboard.png` | KPI cards, Recharts revenue trajectory, order mix donut, low-stock alerts |

For full production hosting steps (MongoDB Atlas, Render/Railway, Vercel/Netlify), see [`DEPLOYMENT.md`](DEPLOYMENT.md).
