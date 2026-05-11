# Tech Masters deployment notes

## Backend (Render)

- **Service URL:** `https://tech-masters-backend.onrender.com`
- **API base path:** `/api` (e.g. products list: `GET https://tech-masters-backend.onrender.com/api/products?page=1&limit=24`)
- **Categories:** `GET https://tech-masters-backend.onrender.com/api/categories`
- **Environment variables:** set `MONGO_URI`, `JWT_SECRET`, and any mail/Cloudinary keys your app already uses. Optional: `ADMIN_EMAILS` as a comma-separated list for admin-only routes (defaults match the app’s admin emails).
- **Git:** deploy from your separate backend repository; after pushing, trigger a redeploy on Render.
- **Cold starts:** Render free tier can sleep the service; the first request after idle may take longer. A scheduled ping or a paid instance reduces wake latency.

### Protected admin routes

CSV upload, delete all, delete one product, and `GET /api/products/inventory` require a valid **Bearer** JWT and an account that passes `adminOnly` (admin role or allowlisted email).

## Frontend (tech-masters-ui)

- **Production API:** set `VITE_API_URL` to your backend API root **including** `/api`, for example:

  `VITE_API_URL=https://tech-masters-backend.onrender.com/api`

  The axios client in `src/api/axios.js` uses this as `baseURL`. If it is unset, the app defaults to `http://localhost:5000/api` (local development only).

- Build: `npm run build` (output in `dist/`). Configure your host (GitHub Pages, Vercel, Netlify, etc.) to inject `VITE_API_URL` at build time.

## Smoke test after deploy

1. `GET /api/categories` returns a JSON array of `{ name, count }`.
2. `GET /api/products?page=1&limit=24` returns `{ items, total, page, pages, limit }`.
3. Open the shop in the browser: home, product listing with pagination, product detail, and (as admin) inventory CSV upload.
