const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

// Helper function to create a user (shared logic)
const createUser = async (req, res) => {
  const username = req.body.username.trim().toLowerCase();
const { password, role } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ msg: 'Please provide username, password, and role' });
  }

  if (!['Owner', 'Staff', 'Accountant'].includes(role)) {
    return res.status(400).json({ msg: 'Invalid role' });
  }

  try {
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = new User({ username, password: hashed, role });
    await user.save();

    res.json({ msg: 'User registered successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
};

// REGISTER ROUTE - Smart logic for first user vs subsequent users
router.post('/register', async (req, res, next) => {
  try {
    const userCount = await User.countDocuments();

    if (userCount === 0) {
      // First user ever → Allow public registration (create the Owner)
      // We still validate role, but anyone can create the first account
      return createUser(req, res);
    } else {
      // Users already exist → Require logged-in Owner
      protect(req, res, () => {
        authorize(['Owner'])(req, res, () => {
          createUser(req, res);
        });
      });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// LOGIN ROUTE (unchanged - public)
router.post('/login', async (req, res) => {
  const username = req.body.username.trim().toLowerCase();
  const password = req.body.password;


  if (!username || !password) {
    return res.status(400).json({ msg: 'Please provide username and password' });
  }

  try {
    const user = await User.findOne({ username });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ token, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;