const jwt = require('jsonwebtoken');
const User = require('../models/User');

// protect: only logged-in users may continue.
// Client must send the header:  Authorization: Bearer <token>
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // throws if invalid/expired

    // WHY load the user from the DB on every request: if the user was deleted
    // or their role changed, the old token shouldn't keep its old powers.
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, user no longer exists' });
    }

    req.user = user; // controllers after this can use req.user
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, token invalid or expired' });
  }
};

// adminOnly: must run AFTER protect (it relies on req.user).
// Usage in a route:  router.post('/', protect, adminOnly, createProduct);
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403).json({ message: 'Access denied, admins only' });
};

module.exports = { protect, adminOnly };
