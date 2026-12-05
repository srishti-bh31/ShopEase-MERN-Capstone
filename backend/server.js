import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import connectDB from "./config/db.js";
import { User, Product, Cart, Wishlist, Order, Review, Coupon } from "./models.js";
import { protect, adminOnly } from "./middleware.js";

dotenv.config();
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const tokenFor = user => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const safeUser = user => ({ id: user._id, name: user.name, email: user.email, role: user.role });

app.get("/api/health", (req, res) => res.json({ status: "ok", app: "ShopEase API" }));

// Authentication
app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 8)
    return res.status(400).json({ message: "Enter a name, valid email and password of at least 8 characters" });
  if (await User.findOne({ email })) return res.status(409).json({ message: "Email already registered" });
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
  res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
}));
app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || "").toLowerCase() });
  if (!user || !await bcrypt.compare(req.body.password || "", user.password))
    return res.status(401).json({ message: "Incorrect email or password" });
  res.json({ token: tokenFor(user), user: safeUser(user) });
}));
app.get("/api/auth/me", protect, (req, res) => res.json({ user: safeUser(req.user) }));

// Products and reviews
app.get("/api/products", asyncRoute(async (req, res) => {
  const filter = {};
  if (req.query.category && req.query.category !== "All") filter.category = req.query.category;
  if (req.query.search) filter.name = { $regex: String(req.query.search), $options: "i" };
  const products = await Product.find(filter).sort({ createdAt: -1 });
  res.json(products);
}));
app.get("/api/products/:id", asyncRoute(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  const reviews = await Review.find({ product: product._id }).populate("user", "name").sort({ createdAt: -1 });
  res.json({ product, reviews });
}));
app.post("/api/products", protect, adminOnly, asyncRoute(async (req, res) => {
  const { name, description, category, price, stock, image } = req.body;
  if (!name || !description || !category || !Number.isFinite(Number(price)) || Number(price) < 0)
    return res.status(400).json({ message: "Complete all required product fields" });
  res.status(201).json(await Product.create({ name, description, category, price, stock, image }));
}));
app.put("/api/products/:id", protect, adminOnly, asyncRoute(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
}));
app.delete("/api/products/:id", protect, adminOnly, asyncRoute(async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: "Product deleted" });
}));
app.post("/api/products/:id/reviews", protect, asyncRoute(async (req, res) => {
  const rating = Number(req.body.rating);
  if (rating < 1 || rating > 5 || !req.body.comment?.trim()) return res.status(400).json({ message: "Enter a rating and review" });
  const review = await Review.findOneAndUpdate(
    { user: req.user._id, product: req.params.id },
    { rating, comment: req.body.comment.trim() }, { upsert: true, new: true, runValidators: true }
  );
  res.status(201).json(review);
}));

// Cart
app.get("/api/cart", protect, asyncRoute(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
  res.json(cart || { items: [] });
}));
app.post("/api/cart", protect, asyncRoute(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: "Product not found" });
  if (quantity < 1 || quantity > product.stock) return res.status(400).json({ message: "Requested quantity is unavailable" });
  let cart = await Cart.findOne({ user: req.user._id }) || new Cart({ user: req.user._id, items: [] });
  const item = cart.items.find(i => i.product.toString() === productId);
  if (item) item.quantity = Math.min(product.stock, item.quantity + Number(quantity));
  else cart.items.push({ product: productId, quantity: Number(quantity) });
  await cart.save();
  res.json(await cart.populate("items.product"));
}));
app.patch("/api/cart/:productId", protect, asyncRoute(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  const item = cart?.items.find(i => i.product.toString() === req.params.productId);
  if (!item) return res.status(404).json({ message: "Cart item not found" });
  const qty = Number(req.body.quantity);
  const product = await Product.findById(req.params.productId);
  if (!Number.isInteger(qty) || qty < 1 || !product || qty > product.stock) return res.status(400).json({ message: "Invalid quantity" });
  item.quantity = qty; await cart.save();
  res.json(await cart.populate("items.product"));
}));
app.delete("/api/cart/:productId", protect, asyncRoute(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) { cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId); await cart.save(); }
  res.json(await (cart || new Cart({ items: [] })).populate("items.product"));
}));

// Wishlist
app.get("/api/wishlist", protect, asyncRoute(async (req, res) => {
  const list = await Wishlist.findOne({ user: req.user._id }).populate("products");
  res.json(list?.products || []);
}));
app.post("/api/wishlist/:id", protect, asyncRoute(async (req, res) => {
  if (!await Product.findById(req.params.id)) return res.status(404).json({ message: "Product not found" });
  const list = await Wishlist.findOneAndUpdate({ user: req.user._id }, { $addToSet: { products: req.params.id } }, { upsert: true, new: true });
  res.json(await list.populate("products"));
}));
app.delete("/api/wishlist/:id", protect, asyncRoute(async (req, res) => {
  const list = await Wishlist.findOneAndUpdate({ user: req.user._id }, { $pull: { products: req.params.id } }, { new: true });
  res.json(await list?.populate("products"));
}));

// Coupons
app.post("/api/coupons/validate", protect, asyncRoute(async (req, res) => {
  const coupon = await Coupon.findOne({ code: String(req.body.code || "").toUpperCase(), active: true });
  if (!coupon || (coupon.expiresAt && coupon.expiresAt < new Date())) return res.status(404).json({ message: "Coupon is invalid or expired" });
  res.json({ code: coupon.code, discountPercent: coupon.discountPercent });
}));
app.get("/api/coupons", protect, adminOnly, asyncRoute(async (req, res) => res.json(await Coupon.find().sort({ createdAt: -1 }))));
app.post("/api/coupons", protect, adminOnly, asyncRoute(async (req, res) => {
  const code = String(req.body.code || "").trim().toUpperCase();
  const percent = Number(req.body.discountPercent);
  if (!code || percent < 1 || percent > 80) return res.status(400).json({ message: "Enter a code and discount between 1 and 80" });
  res.status(201).json(await Coupon.create({ code, discountPercent: percent, expiresAt: req.body.expiresAt || undefined }));
}));
app.delete("/api/coupons/:id", protect, adminOnly, asyncRoute(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id); res.json({ message: "Coupon deleted" });
}));

// Orders
app.post("/api/orders", protect, asyncRoute(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
  if (!cart?.items.length) return res.status(400).json({ message: "Your cart is empty" });
  if (!req.body.address?.trim()) return res.status(400).json({ message: "Delivery address is required" });
  let total = 0; const items = [];
  for (const item of cart.items) {
    if (!item.product || item.product.stock < item.quantity) return res.status(400).json({ message: "A product is out of stock" });
    total += item.product.price * item.quantity;
    items.push({ product: item.product._id, name: item.product.name, price: item.product.price, quantity: item.quantity });
  }
  let discount = 0;
  if (req.body.coupon) {
    const coupon = await Coupon.findOne({ code: String(req.body.coupon).toUpperCase(), active: true });
    if (coupon && (!coupon.expiresAt || coupon.expiresAt >= new Date())) discount = coupon.discountPercent;
  }
  total = Math.round(total * (1 - discount / 100) * 100) / 100;
  const order = await Order.create({ user: req.user._id, items, total, address: req.body.address, paymentMethod: "Cash on Delivery" });
  for (const item of cart.items) await Product.findByIdAndUpdate(item.product._id, { $inc: { stock: -item.quantity } });
  cart.items = []; await cart.save();
  res.status(201).json(order);
}));
app.get("/api/orders/my", protect, asyncRoute(async (req, res) => res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }))));
app.get("/api/orders", protect, adminOnly, asyncRoute(async (req, res) => res.json(await Order.find().populate("user", "name email").sort({ createdAt: -1 }))));
app.patch("/api/orders/:id/status", protect, adminOnly, asyncRoute(async (req, res) => {
  const allowed = ["Placed", "Processing", "Shipped", "Delivered", "Cancelled"];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: "Invalid order status" });
  const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
}));

app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 11000) return res.status(409).json({ message: "This record already exists" });
  res.status(500).json({ message: "Server error. Check backend terminal." });
});

const PORT = process.env.PORT || 5000;
connectDB().then(() => app.listen(PORT, () => console.log(`ShopEase API running on ${PORT}`)))
  .catch(err => { console.error("Database connection failed:", err.message); process.exit(1); });
