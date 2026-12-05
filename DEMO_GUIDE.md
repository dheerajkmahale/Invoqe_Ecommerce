# Demonstration & Screenshot Guide — Invoqe E-Commerce

Use this guide to capture clean portfolio screenshots in `docs/screenshots/` and deliver a structured **3–5 minute live demonstration** for internship reviews and 2027 campus placements.

---

## 1. Pre-Demo Environment Checklist

1. Ensure MongoDB is running locally (or connected to MongoDB Atlas).
2. Confirm clean seed state:
   ```bash
   npm run seed:admin --prefix server
   npm run seed:data --prefix server
   ```
3. Start both servers concurrently:
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173` in Chrome/Edge (`1440×900` desktop for main screenshots; `390×844` DevTools device preset for mobile checks).

---

## 2. Screenshot Capture Checklist (`docs/screenshots/`)

| Filename | Route / State | Viewport | What Must Be Visible |
| --- | --- | --- | --- |
| `01-homepage.png` | `/` | `1440×900` | Navbar with search/cart badges, HeroBanner, CategoryGrid, Trending & Featured product cards |
| `02-product-listing.png` | `/products?category=electronics&sort=price-low` | `1440×900` | Sidebar filters (category, brand, price, rating, in-stock), URL query params, sorted product grid |
| `03-product-reviews.png` | `/product/<id>` (scrolled to reviews) | `1440×900` | 5★–1★ distribution bars, Verified Purchase badge, interactive star selector, Helpful button |
| `04-cart-checkout.png` | `/cart` or `/checkout` | `1440×900` | Line items with stock limits, `INVOQE10` coupon applied, shipping address & payment options |
| `05-orders-tracking.png` | `/orders` | `1440×900` | Status filter pills, order cards with `INVOQE-*` tracking number and cancel/status badge |
| `06-admin-dashboard.png` | `/admin` (signed in as admin) | `1440×900` | KPI summary cards, Recharts AreaChart/PieChart/BarChart, Low Stock Watchlist, Recent Orders |
| `07-mobile-storefront.png` | `/products` | `390×844` | Responsive mobile navbar, drawer filters, and 1-column product cards |

---

## 3. 3–5 Minute Demo Video Script

### Part 1: Architecture & Tech Stack (0:00 – 0:45)
- Introduce **Invoqe_Ecommerce** as a full-stack JavaScript MERN application inspired by Amazon and Flipkart.
- Highlight the modular structure: React 19 + Vite + Tailwind CSS v4 frontend (`React.lazy` code-splitting) paired with an MVC Express.js REST API, Mongoose schemas (`User`, `Product`, `Category`, `Cart`, `Wishlist`, `Order`, `Review`), JWT + `httpOnly` cookies, and automated test coverage (`129` checks across 8 suites).

### Part 2: Customer Discovery & Guest-to-User Sync (0:45 – 1:45)
- Start **unauthenticated** on `/`: show trending/featured products and navigate to `/products`.
- Demonstrate keyword search (`Sony`), category/brand/price filters, and URL query synchronization (`/products?category=electronics...`).
- Add a product to Cart and Wishlist as a guest (stored in `localStorage`), then **register/sign in** on `/login` or `/register` — point out the immediate cart & wishlist count sync into MongoDB.

### Part 3: Checkout, Stock Integrity & Order Tracking (1:45 – 2:45)
- Open `/cart`, apply promo code `INVOQE10`, and proceed to `/checkout` (show coupon carry-over and auto-populated address).
- Place the order: point out the generated `INVOQE-*` tracking number, server-side price snapshotting, and automatic cart clearing.
- Visit `/orders` to show live order status filtering (`Processing` / `Confirmed`).

### Part 4: Admin Console & Verified Purchase Flow (2:45 – 4:00)
- Sign in with your administrator credentials and open `/admin`.
- Showcase the **Analytics Overview** (Recharts revenue trajectory, order status donut, category inventory chart, and low-stock alerts).
- Open `/admin/orders`, inspect the customer's newly placed order, and transition its status to **`delivered`**.
- Mention `/admin/products`, `/admin/categories`, and `/admin/customers` (RBAC with self-protection guards).

### Part 5: Verified Reviews & Wrap-Up (4:00 – 4:45)
- Switch back to the customer account, open the delivered product's `/product/:id` page, and submit a 5-star review — highlight the server-enforced **Verified Purchase** badge, instant average rating recalculation, and sort/helpful voting controls.
- Conclude with deployment readiness ([`DEPLOYMENT.md`](DEPLOYMENT.md) for MongoDB Atlas, Render/Railway, Vercel/Netlify) and zero-vulnerability production audits.
