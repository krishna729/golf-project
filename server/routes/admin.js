const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Score = require('../models/Score');
const Draw = require('../models/Draw');
const Charity = require('../models/Charity');
const Subscription = require('../models/Subsciption');
const { protect } = require('./auth');
const { sendDrawResults, sendWinnerAlert, sendPayoutConfirmed } = require('../utils/emailService');

const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admin access only' });
  next();
};
const auth = [protect, adminOnly];

// ── STATS ──────────────────────────────────────────────────────────────
router.get('/stats', auth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const activeSubscribers = await User.countDocuments({ subscriptionStatus: 'active' });
    const totalCharities = await Charity.countDocuments();
    const subs = await Subscription.find({ status: 'active' });
    const totalPrizePool = subs.reduce((a, s) => a + (s.prizePoolContribution || 0), 0);
    const totalCharity = subs.reduce((a, s) => a + (s.charityContribution || 0), 0);
    const totalDraws = await Draw.countDocuments({ published: true });
    res.json({ totalUsers, activeSubscribers, totalCharities, totalPrizePool, totalCharity, totalDraws });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── USERS ──────────────────────────────────────────────────────────────
router.get('/users', auth, async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).populate('charity', 'name').select('-password');
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/users/:id', auth, async (req, res) => {
  try {
    const { name, subscriptionStatus, subscriptionPlan } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { name, subscriptionStatus, subscriptionPlan }, { new: true }).select('-password');
    res.json(user);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/users/:id', auth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await Score.deleteMany({ user: req.params.id });
    res.json({ message: 'User deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/users/:id/scores', auth, async (req, res) => {
  try {
    const scores = await Score.find({ user: req.params.id }).sort({ date: -1 });
    res.json(scores);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/scores/:id', auth, async (req, res) => {
  try {
    const score = await Score.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(score);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── CHARITIES ──────────────────────────────────────────────────────────
router.get('/charities', auth, async (req, res) => {
  try { res.json(await Charity.find()); } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/charities', auth, async (req, res) => {
  try { res.status(201).json(await Charity.create(req.body)); } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/charities/:id', auth, async (req, res) => {
  try { res.json(await Charity.findByIdAndUpdate(req.params.id, req.body, { new: true })); } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/charities/:id', auth, async (req, res) => {
  try { await Charity.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── DRAWS ──────────────────────────────────────────────────────────────
const generateRandom = () => { const n = new Set(); while (n.size < 5) n.add(Math.floor(Math.random() * 45) + 1); return [...n]; };

router.post('/draws/simulate', auth, async (req, res) => {
  try {
    const { drawType = 'random', month, year } = req.body;
    const numbers = generateRandom();
    const users = await User.find({ subscriptionStatus: 'active' });
    const preview = [];
    for (const u of users) {
      const scores = await Score.find({ user: u._id }).sort({ date: -1 }).limit(5);
      const matched = numbers.filter(n => scores.map(s => s.value).includes(n));
      if (matched.length >= 3) preview.push({ user: { name: u.name, email: u.email }, matched, matchCount: matched.length });
    }
    res.json({ numbers, drawType, preview, simulated: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/draws/run', auth, async (req, res) => {
  try {
    const { drawType = 'random', month, year, jackpotRollover = false } = req.body;
    const numbers = generateRandom();
    const subs = await Subscription.find({ status: 'active' });
    const totalPool = subs.reduce((a, s) => a + (s.prizePoolContribution || 0), 0);
    const pools = { '5-match': Math.round(totalPool * 0.4), '4-match': Math.round(totalPool * 0.35), '3-match': Math.round(totalPool * 0.25) };
    const users = await User.find({ subscriptionStatus: 'active' });
    const winners = [];
    for (const u of users) {
      const scores = await Score.find({ user: u._id }).sort({ date: -1 }).limit(5);
      const matched = numbers.filter(n => scores.map(s => s.value).includes(n));
      if (matched.length >= 3) {
        const matchType = `${matched.length}-match`;
        winners.push({ user: u._id, matchType, matchedNumbers: matched, prizeAmount: 0 });
      }
    }
    // Divide prize per tier equally
    ['5-match', '4-match', '3-match'].forEach(tier => {
      const tierWinners = winners.filter(w => w.matchType === tier);
      if (tierWinners.length > 0) tierWinners.forEach(w => w.prizeAmount = Math.round(pools[tier] / tierWinners.length));
    });
    const draw = await Draw.create({ month: month || new Date().getMonth() + 1, year: year || new Date().getFullYear(), drawnNumbers: numbers, drawType, winners, totalPrizePool: totalPool, jackpotRolledOver: jackpotRollover });
    res.status(201).json(draw);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/draws/:id/publish', auth, async (req, res) => {
  try {
    const draw = await Draw.findByIdAndUpdate(req.params.id, { published: true }, { new: true })
      .populate('winners.user', 'name email');
    // PRD §13 — notify ALL active subscribers of draw results
    const subscribers = await User.find({ subscriptionStatus: 'active', role: 'user' });
    subscribers.forEach(u => sendDrawResults(u, draw));
    // PRD §13 — send winner alert to each winner
    draw.winners.forEach(w => {
      if (w.user) sendWinnerAlert(w.user, w, draw);
    });
    res.json(draw);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/draws', auth, async (req, res) => {
  try { res.json(await Draw.find().sort({ year: -1, month: -1 }).populate('winners.user', 'name email')); } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── WINNERS ──────────────────────────────────────────────────────────────
router.put('/draws/:drawId/winners/:userId/verify', auth, async (req, res) => {
  try {
    const draw = await Draw.findById(req.params.drawId);
    const winner = draw.winners.find(w => w.user.toString() === req.params.userId);
    if (!winner) return res.status(404).json({ message: 'Winner not found' });
    winner.verified = req.body.verified;
    if (req.body.paymentStatus) winner.paymentStatus = req.body.paymentStatus;
    await draw.save();
    if (req.body.paymentStatus === 'paid') {
      await User.findByIdAndUpdate(req.params.userId, { $inc: { totalWon: winner.prizeAmount } });
      // PRD §13 — payout confirmed email
      const paidUser = await User.findById(req.params.userId);
      if (paidUser) sendPayoutConfirmed(paidUser, winner.prizeAmount);
    }
    res.json(draw);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;