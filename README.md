# The Golden Crumb

Full-stack web application for **The Golden Crumb**, an artisan bakery and patisserie featuring an online storefront, pickup & local delivery checkout, custom celebration cake builder, bakery concierge assistant, and a protected staff management desk.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons
- **Build Tooling:** Vite
- **Backend:** Node.js, Express (`server.ts`) with JSON persistence (`server/store.ts`)
- **Assistant:** Google Gemini SDK (`@google/genai`) served via `/api/chat`

## Features

- **Storefront & Menu:** Category and dietary filtering, expandable item descriptions, product quick-view modal, oven bake schedule, and direct **Order Now** or **Add to Bag** flows.
- **Pickup & Local Delivery Checkout:** Supports both bakery pickup windows and local street delivery, order reference generation (`#GC-XXXX`), and live order tracking.
- **Custom Celebration Cakes:** Interactive cake size, flavor, finish, and inscription estimator routed to staff inquiries.
- **Bakery Concierge:** Live AI bakery assistant grounded in current menu availability, allergens, oven schedule, and store hours.
- **Bakery Desk (`/admin`):** Passcode-protected dashboard with analytics, live order status management (`Pending Confirmation`, `Confirmed`, `Ready for Pickup`, `Delivered`, `Completed`, `Cancelled`), 1-click **Mark Delivered**, printable kitchen tickets, CSV exports, catalog & image uploads, and storefront settings.

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and set your values:
   ```bash
   cp .env.example .env
   ```
   - `GEMINI_API_KEY`: Google Gemini API key for `/api/chat`
   - `BAKERY_ADMIN_PASSCODE`: Staff portal passcode (optional; can also be initialized via the `/admin` setup form)
   - `APP_URL`: Base URL (e.g. `http://localhost:3000`)

3. **Run in development:**
   ```bash
   npm run dev
   ```
   App and API server run together on `http://localhost:3000`.

4. **Build and run for production:**
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Cloudflare Deployment (Frontend + Backend + D1)

This project includes a Cloudflare Worker (`worker.ts`), `wrangler.jsonc`, and a Cloudflare D1 SQLite schema (`schema.sql`) so the React frontend (`dist/`) and full `/api/*` backend run together on Cloudflare's free tier:

1. **Create a D1 database:**
   ```bash
   npx wrangler d1 create the-golden-crumb-db
   ```
   Copy the `database_id` from the output into `wrangler.jsonc`.

2. **Initialize the schema & set secrets:**
   ```bash
   npm run cf:db:init
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put SESSION_SECRET
   # Optional: set BAKERY_ADMIN_PASSCODE via secret, or create it on first visit to /admin
   npx wrangler secret put BAKERY_ADMIN_PASSCODE
   ```

3. **Build & deploy:**
   ```bash
   npm run cf:deploy
   ```

