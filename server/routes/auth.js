const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const passport = require('../config/passport');
const User = require('../models/User');
const { sendWelcomeEmail } = require('../utils/emailService');

// ── JWT Middleware ─────────────────────────────────────────────────────────────
const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Not authorized — no token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password').populate('charity');
    if (!req.user) return res.status(401).json({ message: 'User not found' });
    next();
  } catch {
    res.status(401).json({ message: 'Token invalid or expired' });
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

const buildUserPayload = (user, token) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  subscriptionStatus: user.subscriptionStatus,
  subscriptionPlan: user.subscriptionPlan,
  subscriptionExpiry: user.subscriptionExpiry,
  charity: user.charity,
  charityPercentage: user.charityPercentage,
  totalWon: user.totalWon,
  googleId: user.googleId,
  token,
});

// ── POST /api/auth/register ────────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, charityId, charityPercentage } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const user = await User.create({
      name,
      email,
      password,
      charity: charityId || null,
      charityPercentage: charityPercentage || 10,
    });

    // PRD §13 — welcome email
    sendWelcomeEmail(user); // fire and forget

    const token = generateToken(user._id);
    res.status(201).json(buildUserPayload(user, token));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/auth/login ───────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).populate('charity');

    // Google-only account (no bcrypt password set yet)
    if (user && user.googleId && !user.password?.startsWith('$2')) {
      return res.status(400).json({
        message: 'This account was created with Google. Please set a password first using "Forgot Password", or continue with Google.',
        googleAccount: true, // frontend can use this flag to show a helpful message
      });
    }

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);
    res.json(buildUserPayload(user, token));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/auth/set-password ────────────────────────────────────────────────
// Allows Google OAuth users to set a password so they can also use email/password login
router.post('/set-password', protect, async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const user = await User.findById(req.user._id);
    user.password = password; // pre-save hook in User model will bcrypt this
    await user.save();

    res.json({ message: 'Password set successfully. You can now login with email and password.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/auth/google ───────────────────────────────────────────────────────
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' })
);

// ── GET /api/auth/google/callback ─────────────────────────────────────────────
router.get('/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${process.env.CLIENT_URL}/login?error=google_failed`,
    session: false,
  }),
  (req, res) => {
    try {
      const token = generateToken(req.user._id);
      res.redirect(`${process.env.CLIENT_URL}/auth/callback?token=${token}`);
    } catch {
      res.redirect(`${process.env.CLIENT_URL}/login?error=token_failed`);
    }
  }
);

// ── GET /api/auth/profile ──────────────────────────────────────────────────────
router.get('/profile', protect, async (req, res) => {
  res.json(req.user);
});

// ── PUT /api/auth/profile ──────────────────────────────────────────────────────
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, charityId, charityPercentage } = req.body;
    const user = await User.findById(req.user._id);
    if (name) user.name = name;
    if (charityId !== undefined) user.charity = charityId || null;
    if (charityPercentage) user.charityPercentage = Math.max(10, Math.min(100, charityPercentage));
    await user.save();
    const updated = await User.findById(user._id).populate('charity').select('-password');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
module.exports.protect = protect;