const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Creates a signed token that contains only the user's id.
// WHY only the id: the token is readable by anyone (it's signed, not encrypted),
// so never put passwords or sensitive data inside it.
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    // SECURITY: we do NOT read "role" from req.body. Otherwise anyone could
    // register themselves as admin. New users are always 'user' (schema default).
    // Create admins manually in the database (or with a seed script later).
    const user = await User.create({ name, email, password });

    res.status(201).json({
      message: 'User registered successfully',
      token: generateToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    // Mongoose validation errors (e.g. password too short) are the client's fault
    if (error.name === 'ValidationError') {
      const message = Object.values(error.errors).map((e) => e.message).join(', ');
      return res.status(400).json({ message });
    }
    console.error('Register error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // password has select:false in the schema, so we must ask for it explicitly
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    // SECURITY: same message for "no such user" and "wrong password", so
    // attackers can't use this endpoint to discover which emails exist.
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({
      message: 'Login successful',
      token: generateToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { register, login };
