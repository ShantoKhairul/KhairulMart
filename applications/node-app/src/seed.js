// node seed.js   (WARNING: deletes all products, then inserts 12)
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');
const Product = require('./models/Product');

const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=80`;

// [name, category, price, discountPrice, rating, stock, isFlashSale, photoId, description]
const rows = [
  ['RGB Mechanical Keyboard', 'Electronics', 4500, 3600, 4.8, 45, true, '1557599443-2071a2df9c19', 'Mechanical keyboard with RGB lighting and tactile switches.'],
  ['Wireless ANC Headphones', 'Electronics', 8500, 6800, 4.7, 30, true, '1505740420928-5e560c06d30e', 'Over-ear headphones with active noise cancelling and 30h battery.'],
  ['Portable Bluetooth Speaker', 'Electronics', 3200, 2500, 4.5, 55, false, '1518671678551-911467efe539', 'Water-resistant speaker with 12 hours of playtime.'],
  ['AMOLED Smart Watch', 'Gadgets', 5500, 4400, 4.6, 35, true, '1523394643039-a2770cf4a2a0', 'Bright AMOLED display with heart-rate and sleep tracking.'],
  ['Ergonomic Gaming Mouse', 'Gadgets', 1800, 1450, 4.7, 60, false, '1605773527852-c546a8584ea3', 'Comfortable gaming mouse with programmable buttons.'],
  ['Wireless Earbuds Pro', 'Gadgets', 4200, 2990, 4.8, 40, true, '1606220588913-b3aacb4d2f46', 'True wireless earbuds with a pocket charging case.'],
  ['Running Sneakers', 'Fashion', 4500, 3600, 4.6, 70, true, '1679284392448-e0812fbe3e8b', 'Breathable running shoes with a cushioned sole.'],
  ['Waterproof Laptop Backpack', 'Fashion', 2800, 2200, 4.5, 50, false, '1681334921874-5bafe8acf433', 'Water-resistant 15.6 inch laptop backpack.'],
  ['Polarized Sunglasses', 'Fashion', 1200, null, 4.4, 80, false, '1502767089025-6572583495f9', 'Black-frame polarized sunglasses with UV400 protection.'],
  ['Classic Leather Wallet', 'Fashion', 1500, null, 4.7, 90, false, '1512415073221-64c70eee25bc', 'Slim bifold wallet in genuine leather.'],
  ['Minimalist LED Desk Lamp', 'Home & Living', 1800, null, 4.6, 65, false, '1524820801657-fd59673fbb05', 'Dimmable desk lamp with three colour temperatures.'],
  ['Insulated Steel Flask', 'Home & Living', 1400, 1100, 4.8, 120, false, '1544003484-3cd181d17917', 'Keeps drinks cold for 24 hours or hot for 12.'],
];

const products = rows.map(([name, category, price, discountPrice, rating, stock, isFlashSale, photo, description]) =>
  ({ name, category, price, discountPrice, rating, stock, isFlashSale, description, image: img(photo) }));

(async () => {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    console.error('Refusing to delete products in production (use --force).');
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const admin = await User.findOne({ email: 'admin@test.com' });
    if (!admin) {
      // The User model hashes the password
      await User.create({ name: 'Admin', email: 'admin@test.com', password: 'password123', role: 'admin' });
    } else {
      await User.updateOne({ _id: admin._id }, { role: 'admin' }); // password unchanged
    }

    await Product.deleteMany({});
    await Product.insertMany(products);
    console.log(`Seeded ${products.length} products. Admin: admin@test.com`);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();