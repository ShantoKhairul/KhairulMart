const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config(); // load .env BEFORE anything reads process.env

const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes'); // NEW

// Fail fast if required settings are missing
if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
  console.error('Missing JWT_SECRET or MONGO_URI in .env');
  process.exit(1);
}

const app = express();

app.use(cors());          // PRODUCTION: restrict to your frontend's origin
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'E-Commerce API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes); // NEW

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});