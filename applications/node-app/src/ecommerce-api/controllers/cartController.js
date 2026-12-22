const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Round to 2 decimals so totals never look like 149.97000000000003
const round2 = (n) => Math.round(n * 100) / 100;

// Turns a cart document into the response we send to the client:
// items with product details, a subtotal per item, and the total price.
// Used by all three cart endpoints so the response shape is always the same.
const buildCartResponse = async (cart) => {
  await cart.populate('items.product'); // replaces product ids with full product data

  // If an admin deleted a product, item.product becomes null. Skip those items.
  const items = cart.items
    .filter((item) => item.product)
    .map((item) => ({
      product: item.product,
      quantity: item.quantity,
      // CHANGED: finalPrice = discountPrice when a valid discount exists, else price
      subtotal: round2(item.product.finalPrice * item.quantity),
    }));

  const totalPrice = round2(items.reduce((sum, item) => sum + item.subtotal, 0));

  return { items, totalPrice };
};

// @route   GET /api/cart
// @access  Logged-in users
const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });

    // No cart yet is not an error, just an empty cart
    if (!cart) return res.json({ items: [], totalPrice: 0 });

    res.json(await buildCartResponse(cart));
  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   POST /api/cart      body: { "productId": "...", "quantity": 2 }
// @access  Logged-in users
// If the product is already in the cart, the quantity is ADDED to the existing one.
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: 'A valid productId is required' });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ message: 'Quantity must be a whole number, 1 or more' });
    }

    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Find this user's cart, or start a new one
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = new Cart({ user: req.user._id, items: [] });

    const existingItem = cart.items.find((item) => item.product.toString() === productId);

    // Total quantity the user would have after this request
    const newQuantity = (existingItem ? existingItem.quantity : 0) + quantity;

    // Stock check: compare against the TOTAL, not just this request
    if (newQuantity > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} in stock (you already have ${existingItem ? existingItem.quantity : 0} in your cart)`,
      });
    }

    if (existingItem) {
      existingItem.quantity = newQuantity;
    } else {
      cart.items.push({ product: productId, quantity });
    }

    await cart.save();
    res.status(200).json(await buildCartResponse(cart));
  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   DELETE /api/cart/:productId
// @access  Logged-in users
const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: 'Invalid product id' });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });

    const itemsBefore = cart.items.length;
    cart.items = cart.items.filter((item) => item.product.toString() !== productId);

    if (cart.items.length === itemsBefore) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    await cart.save();
    res.json(await buildCartResponse(cart));
  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getCart, addToCart, removeFromCart };