const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subsciption');
const User = require('../models/User');
const { protect } = require('./auth');

const PLANS = {
  monthly: { amount: 1999, label: 'Monthly', durationDays: 30 },
  yearly: { amount: 19999, label: 'Yearly', durationDays: 365 },
};

// GET /api/subscriptions/my
router.get('/my', protect, async (req, res) => {
  try {
    const sub = await Subscription.findOne({ user: req.user._id, status: 'active' }).sort({ createdAt: -1 });
    res.json(sub);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/subscriptions/create
router.post('/create', protect, async (req, res) => {
  try {
    const { plan } = req.body;
    if (!PLANS[plan]) return res.status(400).json({ message: 'Invalid plan' });

    const { amount, durationDays } = PLANS[plan];
    const charityContribution = Math.round(amount * (req.user.charityPercentage / 100));
    const prizePoolContribution = amount - charityContribution;

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + durationDays);

    const sub = await Subscription.create({
      user: req.user._id, plan, amount, charityContribution,
      prizePoolContribution, endDate, status: 'active',
    });

    await User.findByIdAndUpdate(req.user._id, {
      subscriptionStatus: 'active',
      subscriptionPlan: plan,
      subscriptionExpiry: endDate,
    });

    res.status(201).json(sub);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/subscriptions/cancel
router.post('/cancel', protect, async (req, res) => {
  try {
    await Subscription.findOneAndUpdate(
      { user: req.user._id, status: 'active' },
      { status: 'cancelled' }
    );
    await User.findByIdAndUpdate(req.user._id, { subscriptionStatus: 'inactive' });
    res.json({ message: 'Subscription cancelled' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;