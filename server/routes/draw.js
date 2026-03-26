const express = require('express');
const router = express.Router();
const Draw = require('../models/Draw');
const Score = require('../models/Score');
const User = require('../models/User');
const Subscription = require('../models/Subsciption');
const { protect } = require('./auth');
const checkSubscription = require('../middleware/checkSubscription');

// ── GET /api/draws/latest ─────────────────────────────────────────────────────
router.get('/latest', protect, checkSubscription, async (req, res) => {
  try {
    const draw = await Draw.findOne({ published: true })
      .sort({ year: -1, month: -1 })
      .populate('winners.user', 'name email');
    res.json(draw);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/draws/my-results ─────────────────────────────────────────────────
// Returns all published draws where the user is a winner.
// IMPORTANT: includes drawId so the frontend can call uploadProof.
router.get('/my-results', protect, checkSubscription, async (req, res) => {
  try {
    const draws = await Draw.find({
      published: true,
      'winners.user': req.user._id,
    }).sort({ year: -1, month: -1 });

    const results = draws.map(d => {
      const myWin = d.winners.find(
        w => w.user.toString() === req.user._id.toString()
      );
      return {
        drawId: d._id,          // ← REQUIRED for proof upload API call
        month: d.month,
        year: d.year,
        drawnNumbers: d.drawnNumbers,
        myWin: myWin ? {
          matchType: myWin.matchType,
          matchedNumbers: myWin.matchedNumbers,
          prizeAmount: myWin.prizeAmount,
          paymentStatus: myWin.paymentStatus,
          verified: myWin.verified,
          proofUrl: myWin.proofUrl,
        } : null,
      };
    });

    res.json(results);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/draws/participation ──────────────────────────────────────────────
// PRD §10 — participation summary: draws entered, upcoming draw date
router.get('/participation', protect, async (req, res) => {
  try {
    const sub = await Subscription.findOne({ user: req.user._id, status: 'active' });
    const subStart = sub?.startDate || req.user.createdAt;

    const drawsEntered = await Draw.countDocuments({
      published: true,
      $expr: {
        $let: {
          vars: { drawDate: { $dateFromParts: { year: '$year', month: '$month', day: 1 } } },
          in: { $gte: ['$$drawDate', new Date(subStart)] },
        },
      },
    });

    const now = new Date();
    const nextDraw = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    res.json({
      drawsEntered,
      nextDrawDate: nextDraw,
      isEligible: req.user.subscriptionStatus === 'active',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/draws/upload-proof/:drawId ──────────────────────────────────────
// User submits a proof URL (image hosted externally) to claim their prize.
router.post('/upload-proof/:drawId', protect, async (req, res) => {
  try {
    const { proofUrl } = req.body;
    if (!proofUrl?.trim()) {
      return res.status(400).json({ message: 'Proof URL is required' });
    }

    const draw = await Draw.findById(req.params.drawId);
    if (!draw) return res.status(404).json({ message: 'Draw not found' });

    const winner = draw.winners.find(
      w => w.user.toString() === req.user._id.toString()
    );
    if (!winner) return res.status(403).json({ message: 'You are not a winner in this draw' });

    if (winner.verified) {
      return res.status(400).json({ message: 'This win has already been verified' });
    }

    winner.proofUrl = proofUrl.trim();
    await draw.save();

    res.json({ message: 'Proof submitted successfully — awaiting admin review' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;