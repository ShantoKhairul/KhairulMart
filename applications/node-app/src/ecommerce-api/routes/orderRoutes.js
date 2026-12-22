const express = require('express');
const {
  checkout,
  verifyPayment,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// Logged-in users
router.post('/checkout', protect, checkout);
router.post('/verify-payment', protect, verifyPayment);
router.get('/my-orders', protect, getMyOrders);

// Admin only
router.get('/', protect, adminOnly, getAllOrders);
router.put('/:id/status', protect, adminOnly, updateOrderStatus);

module.exports = router;