require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./dist/models/User");
const Product = require("./dist/models/Product");

const sampleProducts = [
  { name: "RGB Mechanical Gaming Keyboard", description: "Tactile blue switches with customizable RGB backlight.", price: 5500, discountPrice: 4290, category: "Electronics", stock: 25, rating: 4.8, isFlashSale: true, image: "/products/keyboard.jpg" },
  { name: "Wireless Noise-Cancelling Headphones", description: "Over-ear Bluetooth 5.3 headphones with 40-hour battery.", price: 8500, discountPrice: 6490, category: "Electronics", stock: 18, rating: 4.9, isFlashSale: true, image: "/products/headphones.jpg" },
  { name: "AMOLED Smart Fitness Watch", description: "Waterproof smartwatch with heart-rate monitor and GPS.", price: 6200, discountPrice: 4500, category: "Gadgets", stock: 30, rating: 4.7, isFlashSale: true, image: "/products/watch.jpg" },
  { name: "Ergonomic Wireless Gaming Mouse", description: "Ultra-lightweight 16000 DPI optical sensor mouse.", price: 3200, discountPrice: 2350, category: "Electronics", stock: 40, rating: 4.6, isFlashSale: false, image: "/products/mouse.jpg" },
  { name: "Waterproof Minimalist Laptop Backpack", description: "Fits up to 15.6-inch laptops with anti-theft pocket.", price: 2800, discountPrice: 1990, category: "Fashion", stock: 35, rating: 4.8, isFlashSale: true, image: "/products/backpack.jpg" },
  { name: "Lightweight Breathable Running Sneakers", description: "Cushioned sole athletic shoes for daily running.", price: 4200, discountPrice: 3150, category: "Fashion", stock: 22, rating: 4.5, isFlashSale: false, image: "/products/sneakers.jpg" },
  { name: "Portable Waterproof Bluetooth Speaker", description: "360-degree surround sound speaker with 12-hour playtime.", price: 3800, discountPrice: 2890, category: "Gadgets", stock: 28, rating: 4.7, isFlashSale: false, image: "/products/speaker.jpg" },
  { name: "Classic Polarized Aviator Sunglasses", description: "UV400 protection lightweight metal frame sunglasses.", price: 1800, discountPrice: 1250, category: "Fashion", stock: 50, rating: 4.6, isFlashSale: false, image: "/products/sunglasses.jpg" },
  { name: "Modern Touch Control LED Desk Lamp", description: "Eye-caring dimmable study lamp with 3 color modes.", price: 2400, discountPrice: 1790, category: "Home & Living", stock: 20, rating: 4.7, isFlashSale: false, image: "/products/lamp.jpg" },
  { name: "True Wireless Earbuds Pro", description: "Active noise cancellation with wireless charging case.", price: 4800, discountPrice: 3590, category: "Gadgets", stock: 32, rating: 4.8, isFlashSale: true, image: "/products/earbuds.jpg" },
  { name: "Handcrafted Genuine Leather Wallet", description: "Slim RFID-blocking bifold leather wallet.", price: 1650, discountPrice: 1190, category: "Fashion", stock: 45, rating: 4.9, isFlashSale: false, image: "/products/wallet.jpg" },
  { name: "Insulated Stainless Steel Coffee Flask", description: "Keeps drinks hot for 12 hours and cold for 24 hours.", price: 1450, discountPrice: 990, category: "Home & Living", stock: 60, rating: 4.7, isFlashSale: false, image: "/products/flask.jpg" },
  /*more*/
  {"name": "24-inch Full HD Monitor", "description": "24-inch Full HD Monitor with quality checked build.", "category": "Electronics", "price": 16500, "discountPrice": 14200, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/monitor.jpg"},
  {"name": "1080p HD Webcam", "description": "1080p HD Webcam with quality checked build.", "category": "Electronics", "price": 2800, "discountPrice": 2200, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/webcam.jpg"},
  {"name": "Dual Band Wi-Fi Router", "description": "Dual Band Wi-Fi Router with quality checked build.", "category": "Electronics", "price": 3200, "discountPrice": 2650, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/router.jpg"},
  {"name": "Portable SSD 1TB", "description": "Portable SSD 1TB with quality checked build.", "category": "Electronics", "price": 9500, "discountPrice": 8200, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/ssd.jpg"},
  {"name": "20000mAh Power Bank", "description": "20000mAh Power Bank with quality checked build.", "category": "Gadgets", "price": 2500, "discountPrice": 1850, "stock": 25, "rating": 4.6, "isFlashSale": true, "image": "/products/powerbank.jpg"},
  {"name": "Mobile Phone Tripod", "description": "Mobile Phone Tripod with quality checked build.", "category": "Gadgets", "price": 1400, "discountPrice": 990, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/tripod.jpg"},
  {"name": "Mini Camera Drone", "description": "Mini Camera Drone with quality checked build.", "category": "Gadgets", "price": 8900, "discountPrice": 7500, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/drone.jpg"},
  {"name": "Cotton Crew Neck T-Shirt", "description": "Cotton Crew Neck T-Shirt with quality checked build.", "category": "Fashion", "price": 750, "discountPrice": 550, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/tshirt.jpg"},
  {"name": "Slim Fit Denim Jeans", "description": "Slim Fit Denim Jeans with quality checked build.", "category": "Fashion", "price": 1850, "discountPrice": 1450, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/jeans.jpg"},
  {"name": "Ladies Leather Handbag", "description": "Ladies Leather Handbag with quality checked build.", "category": "Fashion", "price": 3200, "discountPrice": 2390, "stock": 25, "rating": 4.6, "isFlashSale": true, "image": "/products/handbag.jpg"},
  {"name": "Classic Baseball Cap", "description": "Classic Baseball Cap with quality checked build.", "category": "Fashion", "price": 550, "discountPrice": 390, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/cap.jpg"},
  {"name": "Electric Kettle 1.8L", "description": "Electric Kettle 1.8L with quality checked build.", "category": "Home & Living", "price": 1600, "discountPrice": 1190, "stock": 25, "rating": 4.6, "isFlashSale": true, "image": "/products/kettle.jpg"},
  {"name": "Kitchen Blender 600W", "description": "Kitchen Blender 600W with quality checked build.", "category": "Home & Living", "price": 3500, "discountPrice": 2890, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/blender.jpg"},
  {"name": "Silent Wall Clock", "description": "Silent Wall Clock with quality checked build.", "category": "Home & Living", "price": 1100, "discountPrice": 850, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/clock.jpg"},
  {"name": "Non-Stick Frying Pan", "description": "Non-Stick Frying Pan with quality checked build.", "category": "Home & Living", "price": 1300, "discountPrice": 990, "stock": 25, "rating": 4.6, "isFlashSale": false, "image": "/products/cookware.jpg"}
  /*end*/
];

async function seedDatabase() {
  await mongoose.connect(process.env.MONGO_URI);
  const hashedPassword = await bcrypt.hash("password123", 10);
  await User.findOneAndUpdate(
    { email: "admin@test.com" },
    { name: "Admin User", email: "admin@test.com", password: hashedPassword, role: "admin" },
    { upsert: true, new: true }
  );
  await Product.deleteMany({});
  await Product.insertMany(sampleProducts);
  console.log("Seeded 12 products with local graphics!");
  process.exit(0);
}
seedDatabase();
