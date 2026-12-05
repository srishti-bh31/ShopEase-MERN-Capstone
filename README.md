# ShopEase – E-Commerce & Order Management System

A MERN-stack capstone project with customer shopping, authentication, cart, wishlist, orders, admin product/order management, reviews and coupons.

## Technology
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Authentication: JWT + bcryptjs

## Requirements
Node.js 18+ and MongoDB (local MongoDB or MongoDB Atlas).

## 1. Backend setup
Open a terminal in the project folder:

```bash
cd backend
npm install
copy .env.example .env
```

Edit `backend/.env` and set `MONGO_URI` and a long random `JWT_SECRET`.

Start backend:
```bash
npm run dev
```
Backend runs at http://localhost:5000

Create sample products and an admin account in another terminal:
```bash
cd backend
npm run seed
```
Seed admin:
- Email: admin@shopease.com
- Password: Admin@12345

Change this password after first login. Seed creates the admin only if it does not already exist.

## 2. Frontend setup
Open another terminal:
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open the Vite URL shown in terminal (normally http://localhost:5173).

## Features
- Register, login and logout
- Browse/search/filter products
- Product details and ratings/reviews
- Persistent database cart and wishlist
- Place orders and view order history
- Coupon validation
- Admin dashboard: create/update/delete products, manage order status and coupons

## Important notes
- This is a college demonstration project. Payment is simulated as Cash on Delivery; it does not collect card details.
- To make a user an admin manually, update that user's `role` field to `admin` in MongoDB.
- Never upload `.env` files, MongoDB credentials or JWT secrets to GitHub.
- Before deployment, configure production CORS, HTTPS, secure cookies/token storage and environment variables.
