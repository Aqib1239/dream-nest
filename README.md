# Dream Nest

Curated property discovery and architectural rental platform built with **React + Vite**, **Redux Toolkit**, **Express.js**, and **MongoDB / Mongoose**.

## Local Setup

### 1. Start the Backend API

```bash
cd server
npm install
# Copy .env.example to .env and configure MONGO_URI and JWT_SECRET
npm run seed    # Optional: idempotently seed 12 curated residences & demo accounts
npm run dev     # Starts on http://localhost:3001 (or `npm start`)
```

### 2. Start the Frontend Client

```bash
cd client
npm install
# Copy .env.example to .env if overriding VITE_API_URL (default: http://localhost:3001)
npm run dev     # Starts on http://localhost:5173
```

### Production Build

```bash
cd client
npm run build
```

## Demo Accounts (Seeded in `Dream_Nest` database)

- **Guest**: `clara.guest@dreamnest.dev` / `DreamGuest2026!`
- **Host 1**: `maya.host@dreamnest.dev` / `DreamHost2026!`
- **Host 2**: `denny.host@dreamnest.dev` / `DreamHost2026!`

## Key Features

- Editorial architectural discovery homepage driven by live MongoDB aggregations
- Multi-filter discovery (keyword, city, category, space type, price range, beds/baths/guests, amenities, sorting, grid/list toggle, pagination)
- Rich property detail pages with multi-photo gallery/lightbox, specs, amenities, neighborhood highlights, host inquiry modal, and overlap-blocking booking calendar
- Side-by-side Property Comparison matrix (up to 4 residences)
- Saved Wishlists & custom Personal Collections
- Live Database Matcher (Smart Concierge) that extracts structured criteria from natural-language queries and scores actual MongoDB listings
- Unified Guest & Host Dashboard (Overview metrics, Saved & Collections, Booking History, My Listings CRUD with drag-and-drop photo ordering, Host Requests accept/decline, Inquiries inbox, Profile & Password settings)
- JWT authentication, password hashing, strict ownership authorization, server-side booking price & overlap validation, hardened Multer image uploads, Helmet headers, and auth rate limiting.
