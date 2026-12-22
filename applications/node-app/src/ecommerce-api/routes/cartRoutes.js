const express = require('express');
const { getCart, addToCart, removeFromCart } = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Every cart route needs a logged-in user, so protect them all at once.
// The cart is found using req.user (from the token), never from a user id in the
// request. That way one user can never read or change another user's cart.
router.use(protect);

router.get('/', getCart);
router.post('/', addToCart);
router.delete('/:productId', removeFromCart);

module.exports = router;