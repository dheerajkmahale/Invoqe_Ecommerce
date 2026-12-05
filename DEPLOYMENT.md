# Deployment Guide — Invoqe E-Commerce Platform

This guide walks through deploying **Invoqe E-Commerce** cleanly across MongoDB Atlas, a Node.js hosting provider (Render or Railway) for `server/`, and a static SPA host (Vercel or Netlify) for `client/`.

---

## 1. Prerequisites

- MongoDB Atlas account and cluster
- GitHub repository pushed with latest `master` branch (never commit `.env` files)
- Backend host account: [Render](https://render.com) or [Railway](https://railway.app)
- Frontend host account: [Vercel](https://vercel.com) or [Netlify](https://www.netlify.com)
- Optional: [Cloudinary](https://cloudinary.com) and [Razorpay](https://razorpay.com) credentials

---

## 2. Database Setup (MongoDB Atlas)

1. Create a free M0 (or higher) cluster in **MongoDB Atlas**.
2. Create a database user with **Read and write to any database** permissions.
3. Under **Network Access**, allow your backend host outbound IPs (or `0.0.0.0/0` for dynamic PaaS IPs during initial setup).
4. Copy the Node.js SRV connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/invoqe_ecommerce?retryWrites=true&w=majority
   ```

---

## 3. Backend Deployment (`server/` on Render or Railway)

1. Create a new **Web Service** connected to this repository.
2. Configure build and start settings:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start` (runs `node server.js`)
3. Add the required environment variables (see [`server/.env.example`](server/.env.example)):
   | Variable | Description | Example |
   | --- | --- | --- |
   | `PORT` | HTTP port (usually injected automatically by host) | `5000` |
   | `NODE_ENV` | Enables production cookie flags & strict `JWT_SECRET` check | `production` |
   | `MONGODB_URI` | MongoDB Atlas SRV URI | `mongodb+srv://...` |
   | `JWT_SECRET` | Random 32+ character signing key (required in production) | `openssl rand -hex 32` |
   | `JWT_EXPIRE` | JWT lifetime | `7d` |
   | `CLIENT_URL` | Deployed frontend URL(s), comma-separated, no trailing slash | `https://invoqe.vercel.app` |
   | `ADMIN_NAME` | Initial admin display name for seeding | `Invoqe Administrator` |
   | `ADMIN_EMAIL` | Initial admin email for seeding | `admin@yourdomain.com` |
   | `ADMIN_PASSWORD` | Initial strong admin password for seeding | *(strong password)* |
   | `CLOUDINARY_CLOUD_NAME` | Optional Cloudinary cloud name | `...` |
   | `CLOUDINARY_API_KEY` | Optional Cloudinary API key | `...` |
   | `CLOUDINARY_API_SECRET` | Optional Cloudinary API secret | `...` |

4. Deploy the backend and verify the health endpoint:
   ```bash
   curl https://your-backend-service.onrender.com/api/health
   ```
   Expected response includes `"status": "success"` and `"database": "connected"`.

---

## 4. Seed Initial Admin & Catalog Data

Once the backend is deployed and connected to MongoDB Atlas, run the seeders once against your Atlas database (via Render Shell / Railway CLI, or locally pointing `MONGODB_URI` to Atlas temporarily):

```bash
# 1. Create the initial administrator account (reads ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD)
npm run seed:admin --prefix server

# 2. (Optional) Populate sample categories & 12 starter products
npm run seed:data --prefix server
```

> Never reuse default development passwords in production. Set strong `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables before running `seed:admin`.

---

## 5. Frontend Deployment (`client/` on Vercel or Netlify)

SPA fallback routing is pre-configured via [`client/vercel.json`](client/vercel.json) and [`client/public/_redirects`](client/public/_redirects) so refreshing deep routes (`/products`, `/product/:id`, `/admin`) works seamlessly.

### Option A: Vercel
1. Import the GitHub repository in Vercel.
2. Set **Root Directory** to `client`.
3. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
4. Add environment variable (see [`client/.env.example`](client/.env.example)):
   - `VITE_API_URL` = `https://your-backend-service.onrender.com/api`
5. Deploy.

### Option B: Netlify
1. Connect the repository in Netlify.
2. Set **Base directory** to `client`, **Build command** to `npm run build`, and **Publish directory** to `client/dist`.
3. Add `VITE_API_URL` in Site Settings -> Environment variables.
4. Deploy.

After frontend deployment, update `CLIENT_URL` on the backend host to match the exact deployed frontend origin (e.g., `https://invoqe-store.vercel.app`) and redeploy/restart the backend so CORS permits browser requests with credentials.

---

## 6. Post-Deploy Smoke Checks

1. **API Health**: `GET https://<backend>/api/health` returns `200` with `"database": "connected"`.
2. **Deep-Route SPA Refresh**: Open `https://<frontend>/products` and refresh the browser — confirms rewrite rules serve `index.html` without 404.
3. **Catalog & Discovery**: Confirm products, categories, search, and filters load from MongoDB Atlas without CORS errors in browser DevTools.
4. **Auth & Cart Sync**: Register a customer, add items before login, sign in, and confirm cart synchronization + `/orders` + review submission work end-to-end.
5. **Admin Console**: Sign in with seeded admin credentials, visit `/admin`, and verify analytics charts load cleanly.
