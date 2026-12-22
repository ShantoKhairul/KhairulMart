const mongoose = require('mongoose');
const Stripe = require('stripe');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');

// Create the Stripe client only when it is first needed.
// WHY: if you only use COD and have no Stripe key yet, the app still starts.
let stripeClient = null;
const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  if (!stripeClient) stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
};

const ORDER_STATUSES = ['processing', 'shipped', 'delivered', 'cancelled'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Put quantities back into stock (used for rollbacks and cancellations)
const restoreStock = async (items) => {
  for (const item of items) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
  }
};

// Take quantities out of stock. Returns true on success, false if any item
// doesn't have enough stock (in which case everything already taken is put back).
// WHY the { stock: { $gte: quantity } } condition: the check and the deduction
// happen in ONE database operation, so two buyers can't both take the last item
// and push stock below zero.
const deductStock = async (items) => {
  const done = [];
  for (const item of items) {
    const result = await Product.updateOne(
      { _id: item.product, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } }
    );
    if (result.modifiedCount === 0) {
      await restoreStock(done); // undo the ones that already succeeded
      return false;
    }
    done.push(item);
  }
  return true;
};

const clearCart = (userId) => Cart.updateOne({ user: userId }, { items: [] });

// ---------------------------------------------------------------------------
// @route   POST /api/orders/checkout     body: { "paymentMethod": "COD" | "STRIPE" }
// @access  Logged-in users
// ---------------------------------------------------------------------------
const checkout = async (req, res) => {
  try {
    const { paymentMethod } = req.body;

    if (!['COD', 'STRIPE'].includes(paymentMethod)) {
      return res.status(400).json({ message: "paymentMethod must be 'COD' or 'STRIPE'" });
    }

    // 1. Load the cart with full product data
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    const cartItems = cart ? cart.items.filter((item) => item.product) : []; // skip deleted products

    if (cartItems.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    // 2. Validate stock (friendly early error; the real protection is deductStock)
    for (const item of cartItems) {
      if (item.quantity > item.product.stock) {
        return res.status(400).json({
          message: `Not enough stock for "${item.product.name}". Available: ${item.product.stock}`,
        });
      }
    }

    // 3. Build order items. SECURITY: prices come from the database,
    //    never from the request, so a client can't pay less.
    const orderItems = cartItems.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      price: item.product.finalPrice, // CHANGED: the discounted price when a valid discount exists
      quantity: item.quantity,
    }));
    // Round to 2 decimals to avoid floating-point surprises like 0.30000000000000004
    const totalAmount =
      Math.round(orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;

    // ------------------------- COD -------------------------
    if (paymentMethod === 'COD') {
      // Deduct stock FIRST. If it fails, no order is created.
      const stockOk = await deductStock(orderItems);
      if (!stockOk) {
        return res.status(400).json({ message: 'Some items just went out of stock. Please review your cart.' });
      }

      let order;
      try {
        order = await Order.create({
          user: req.user._id,
          items: orderItems,
          totalAmount,
          paymentMethod: 'COD',
          paymentStatus: 'pending', // cash is collected on delivery
          stockDeducted: true,
        });
      } catch (err) {
        await restoreStock(orderItems); // order failed, so give the stock back
        throw err;
      }

      await clearCart(req.user._id);
      return res.status(201).json(order);
    }

    // ------------------------- STRIPE -------------------------
    const stripe = getStripe();
    if (!stripe) {
      return res.status(500).json({ message: 'Stripe is not configured on the server' });
    }

    // Create the order as 'pending'. Stock is NOT deducted and the cart is NOT
    // cleared yet: that happens only after payment is confirmed (verify-payment).
    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
      paymentMethod: 'STRIPE',
      paymentStatus: 'pending',
    });

    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: orderItems.map((item) => ({
          price_data: {
            currency: 'bdt', // change if your Stripe account supports another currency
            product_data: { name: item.name },
            unit_amount: Math.round(item.price * 100), // Stripe wants the smallest unit (cents)
          },
          quantity: item.quantity,
        })),
        client_reference_id: order._id.toString(),
        metadata: { orderId: order._id.toString() },
        // Stripe replaces {CHECKOUT_SESSION_ID} with the real session id
        success_url: `${process.env.CLIENT_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.CLIENT_URL}/payment-cancelled`,
      });

      order.stripeSessionId = session.id;
      await order.save();

      return res.status(201).json({ order, sessionUrl: session.url });
    } catch (stripeError) {
      // Stripe failed, so don't leave a useless pending order behind
      await Order.findByIdAndDelete(order._id);
      console.error('Stripe error:', stripeError.message);
      return res.status(502).json({ message: 'Could not create the Stripe checkout session' });
    }
  } catch (error) {
    console.error('Checkout error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ---------------------------------------------------------------------------
// @route   POST /api/orders/verify-payment    body: { "orderId": "..." } or { "sessionId": "..." }
// @access  Logged-in users
// ---------------------------------------------------------------------------
const verifyPayment = async (req, res) => {
  try {
    const { orderId, sessionId } = req.body;

    // Find the order. We always filter by user: you can only verify YOUR orders.
    let order = null;
    if (orderId && mongoose.isValidObjectId(orderId)) {
      order = await Order.findOne({ _id: orderId, user: req.user._id });
    } else if (sessionId) {
      order = await Order.findOne({ stripeSessionId: sessionId, user: req.user._id });
    } else {
      return res.status(400).json({ message: 'orderId or sessionId is required' });
    }

    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.paymentMethod !== 'STRIPE') {
      return res.status(400).json({ message: 'This order is not a Stripe order' });
    }
    if (order.paymentStatus === 'paid') {
      return res.json({ message: 'Payment already verified', order }); // safe to call twice
    }

    const stripe = getStripe();
    if (!stripe) return res.status(500).json({ message: 'Stripe is not configured on the server' });

    // SECURITY: ask Stripe directly, using the session id WE saved on the order.
    // Never trust the browser saying "I paid".
    const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);

    if (session.payment_status !== 'paid') {
      return res.status(402).json({
        message: 'Payment not completed yet',
        stripePaymentStatus: session.payment_status,
      });
    }

    // "Claim" the order in ONE atomic step: only one request can flip
    // pending -> paid. If verify-payment is called twice at the same time,
    // the second one gets null here, so stock is never deducted twice.
    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: 'pending' },
      { paymentStatus: 'paid' },
      { new: true }
    );
    if (!claimed) return res.json({ message: 'Payment already verified', order });

    const stockOk = await deductStock(claimed.items);
    if (!stockOk) {
      // The customer paid, but someone else bought the last items meanwhile.
      // We record this honestly: paid + cancelled = needs a manual refund.
      claimed.orderStatus = 'cancelled';
      await claimed.save();
      return res.status(409).json({
        message: 'Payment received, but items are no longer in stock. The order was cancelled and needs a refund.',
        order: claimed,
      });
    }

    claimed.stockDeducted = true;
    await claimed.save();
    await clearCart(req.user._id);

    res.json({ message: 'Payment verified', order: claimed });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/orders/my-orders
// @access  Logged-in users
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Get my orders error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/orders
// @access  Admin
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name email') // only these fields, never the password
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Get all orders error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   PUT /api/orders/:id/status     body: { "orderStatus": "shipped" }
// @access  Admin
const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;

    if (!ORDER_STATUSES.includes(orderStatus)) {
      return res.status(400).json({ message: `orderStatus must be one of: ${ORDER_STATUSES.join(', ')}` });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // WHY block this: un-cancelling would need stock to be deducted again.
    if (order.orderStatus === 'cancelled') {
      return res.status(400).json({ message: 'A cancelled order cannot be changed' });
    }

    // Cancelling: put the items back on the shelf (only if we had taken them).
    // NOTE: a paid Stripe order also needs a refund, done in the Stripe dashboard.
    if (orderStatus === 'cancelled' && order.stockDeducted) {
      await restoreStock(order.items);
      order.stockDeducted = false;
    }

    // With Cash on Delivery, the money arrives when the order is delivered
    if (order.paymentMethod === 'COD' && orderStatus === 'delivered') {
      order.paymentStatus = 'paid';
    }

    order.orderStatus = orderStatus;
    await order.save();
    res.json(order);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { checkout, verifyPayment, getMyOrders, getAllOrders, updateOrderStatus };