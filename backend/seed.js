import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import connectDB from "./config/db.js";
import { User, Product, Coupon } from "./models.js";
dotenv.config();

await connectDB();
const email = "admin@shopease.com";
if (!await User.findOne({ email })) {
  await User.create({ name: "ShopEase Admin", email, password: await bcrypt.hash("Admin@12345", 12), role: "admin" });
  console.log("Admin created: admin@shopease.com / Admin@12345");
} else console.log("Admin already exists");
if (!await Product.countDocuments()) {
  await Product.insertMany([
    { name:"Wireless Headphones", description:"Comfortable wireless headphones with clear sound and long battery life.", category:"Electronics", price:1499, stock:25, featured:true, image:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700" },
    { name:"Classic Wrist Watch", description:"A minimal everyday watch with a clean, timeless design.", category:"Fashion", price:1199, stock:18, image:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700" },
    { name:"Everyday Backpack", description:"A practical backpack for college, work and everyday travel.", category:"Accessories", price:899, stock:30, image:"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700" },
    { name:"Ceramic Coffee Mug", description:"A reusable ceramic mug for your favourite hot drinks.", category:"Home", price:349, stock:40, image:"https://images.unsplash.com/photo-1511920170033-f8396924c348?w=700" },
    { name:"Running Sneakers", description:"Lightweight everyday sneakers for comfortable walking.", category:"Fashion", price:1799, stock:14, image:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700" },
    { name:"Desk Lamp", description:"A modern desk lamp for your study or work space.", category:"Home", price:699, stock:22, image:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700" }
  ]);
  console.log("Sample products added");
}
if (!await Coupon.findOne({ code: "WELCOME10" })) await Coupon.create({ code:"WELCOME10", discountPercent:10 });
console.log("Seed complete");
process.exit(0);
